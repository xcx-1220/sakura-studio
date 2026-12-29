using System;
using System.IO;
using System.Text;
using System.Linq;
using System.Reflection;
using System.Security.Cryptography;
using System.Collections.Generic;
using System.Diagnostics;
using System.Threading;
using System.Web.Script.Serialization;

// A trusted copy of each repairable file is built into this executable.
// Neither download data nor backup metadata can add a file to the allowlist.
internal sealed class CareFiles {
 internal readonly string Root,App,Main;
 internal readonly Dictionary<string,byte[]> Expected=new Dictionary<string,byte[]>(StringComparer.Ordinal);
 internal const string RuntimeHash="f691be7921d1e32d13307f3ed4ef16958d2ea36b69586c5a51043cbd220ca825";
 readonly Func<bool> inUse;
 internal CareFiles(string root,bool portable,Func<bool> running=null){
  inUse=running??InUse;
  Root=Path.GetFullPath(root);
  Main=portable?"SakuraStudio.exe":"Sakura53.exe";
  App=portable?Path.Combine(Root,"app"):Root;
  var assembly=Assembly.GetExecutingAssembly();
  foreach(string key in assembly.GetManifestResourceNames().Where(k=>k.StartsWith("restore.",StringComparison.Ordinal))){
   using(var data=assembly.GetManifestResourceStream(key))
   using(var buffer=new MemoryStream()){data.CopyTo(buffer);Expected.Add(key.Substring(8),buffer.ToArray());}
  }
 }
 internal static string Hash(byte[] bytes){
  using(var h=SHA256.Create())return BitConverter.ToString(h.ComputeHash(bytes)).Replace("-","").ToLowerInvariant();
 }
 internal static string FileHash(string file){
  using(var stream=File.OpenRead(file))using(var h=SHA256.Create())
   return BitConverter.ToString(h.ComputeHash(stream)).Replace("-","").ToLowerInvariant();
 }
 internal static void Plain(string path){
  try{if((File.GetAttributes(path)&FileAttributes.ReparsePoint)!=0)throw new InvalidDataException("发现链接，请改用完整解压的本机目录。");}
  catch(FileNotFoundException){}catch(DirectoryNotFoundException){}
 }
 internal string Target(string name){
  if(!Expected.ContainsKey(name)||Path.GetFileName(name)!=name)throw new InvalidDataException("备份文件名不匹配。");
  string file=Path.Combine(name==Main?Root:App,name);
  Plain(Root);Plain(App);Plain(file);return file;
 }
 internal string[] Differences(){
  if(Expected.Count==0)throw new InvalidDataException("维护程序缺少修复资源。");
  return Expected.Keys.Where(name=>{
   var path=Target(name);
   return !File.Exists(path)||new FileInfo(path).Length!=Expected[name].Length||Hash(Expected[name])!=FileHash(path);
  }).OrderBy(x=>x).ToArray();
 }
 static byte[] Snapshot(string file){
  Plain(file);if(!File.Exists(file))return null;
  if(new FileInfo(file).Length>12582912)throw new InvalidDataException("待备份文件过大，请另解压一份。");
  return File.ReadAllBytes(file);
 }
 static string Digest(byte[] bytes){return bytes==null?"-":Hash(bytes);}
 static void Install(string dest,byte[] bytes){
  Plain(dest);
  if(bytes==null){if(File.Exists(dest))File.Delete(dest);return;}
  string tmp=dest+"."+Guid.NewGuid().ToString("N")+".tmp";
  try{
   using(var f=new FileStream(tmp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
    f.Write(bytes,0,bytes.Length);f.Flush(true);
   }
   if(File.Exists(dest))File.Replace(tmp,dest,null);else File.Move(tmp,dest);
  }finally{if(File.Exists(tmp))File.Delete(tmp);}
 }
 string Backups{get{return Path.Combine(Root,"维护备份");}}
 string Latest(){
  Plain(Backups);if(!Directory.Exists(Backups))return null;
  foreach(var dir in Directory.GetDirectories(Backups,"repair-*").OrderByDescending(x=>x,StringComparer.Ordinal)){
   Plain(dir);
   if(File.Exists(Path.Combine(dir,"complete"))&&!File.Exists(Path.Combine(dir,"undone")))return dir;
  }
  return null;
 }
 internal bool CanUndo(){return Latest()!=null;}
 internal static bool InUse(){
  Mutex active;
  if(!Mutex.TryOpenExisting(@"Local\SakuraStudio4Css",out active))return false;
  active.Dispose();return true;
 }
 internal int Repair(bool undo,string[] confirmed){
  using(var gate=new Mutex(false,@"Local\SakuraStudioCareWrite")){
   bool own=false;
   try{
    try{own=gate.WaitOne(0);}catch(AbandonedMutexException){own=true;}
    if(!own||inUse())throw new InvalidOperationException("请先在托盘退出画室或等待另一次维护结束。");
    return Transaction(undo,confirmed);
   }finally{if(own)gate.ReleaseMutex();}
  }
 }
 int Transaction(bool undo,string[] confirmed){
  var changes=new Dictionary<string,byte[]>();var before=new Dictionary<string,byte[]>();
  var required=new Dictionary<string,string>();
  string dir;
  Plain(Root);Plain(App);Plain(Backups);
  if(undo){
   dir=Latest();if(dir==null)throw new InvalidOperationException("没有可撤销的修复。");
   var index=Path.Combine(dir,"index.txt");Plain(index);
   if(!File.Exists(index)||new FileInfo(index).Length>16384)throw new InvalidDataException("备份目录不完整。");
   foreach(string row in File.ReadAllLines(index)){
    string[] parts=row.Split('|');
    if(parts.Length!=3||!Expected.ContainsKey(parts[0])||Hash(Expected[parts[0]])!=parts[2]||changes.ContainsKey(parts[0]))
     throw new InvalidDataException("备份与本版本不匹配。");
    string name=parts[0];
    var data=parts[1]=="-"?null:Snapshot(Path.Combine(dir,name+".bak"));
    if(Digest(data)!=parts[1])throw new InvalidDataException("备份校验失败。");
    changes.Add(name,data);required.Add(name,parts[2]);
   }
   if(changes.Count==0)throw new InvalidDataException("备份为空。");
  }else{
   var names=Differences();
   if(!names.SequenceEqual(confirmed))throw new IOException("检查后文件发生变化，请重新检查。");
   if(names.Length==0)return 0;
   foreach(var name in names)changes.Add(name,Expected[name]);
   dir=Path.Combine(Backups,"repair-"+DateTime.UtcNow.ToString("yyyyMMdd-HHmmss-fffffff")+"-"+Guid.NewGuid().ToString("N"));
   Directory.CreateDirectory(dir);
  }
  foreach(string name in changes.Keys){
   byte[] data=Snapshot(Target(name));before.Add(name,data);
   if(undo&&Digest(data)!=required[name])throw new IOException("修复后文件已改变，已停止撤销。");
   if(!undo&&data!=null)File.WriteAllBytes(Path.Combine(dir,name+".bak"),data);
  }
  if(!undo){
   File.WriteAllLines(Path.Combine(dir,"index.txt"),changes.Select(k=>k.Key+"|"+Digest(before[k.Key])+"|"+Hash(k.Value)));
  }
  Directory.CreateDirectory(App);
  var done=new Stack<string>();
  try{
   foreach(var item in changes){
    var target=Target(item.Key);
    if(Digest(Snapshot(target))!=Digest(before[item.Key]))throw new IOException("维护时检测到外部修改。");
    Install(target,item.Value);done.Push(item.Key);
    if(Digest(Snapshot(target))!=Digest(item.Value))throw new IOException("写入校验失败。");
   }
   using(var mark=new FileStream(Path.Combine(dir,undo?"undone":"complete"),FileMode.CreateNew,FileAccess.Write)){}
  }catch{
   bool failed=false;
   foreach(var name in done)try{Install(Target(name),before[name]);}catch{failed=true;}
   if(failed)throw new IOException("回退未完成，请保留维护备份并重新解压安装包。");
   throw;
  }
  return changes.Count;
 }
 internal string Node(){
  if(Main=="SakuraStudio.exe"){
   var bin=Path.Combine(App,"runtime");Plain(bin);
   var file=Path.Combine(bin,"node.exe");Plain(file);
   return File.Exists(file)&&FileHash(file)==RuntimeHash?file:null;
  }
  foreach(var p in (Environment.GetEnvironmentVariable("PATH")??"").Split(';')){
   if(!System.Text.RegularExpressions.Regex.IsMatch(p,@"^[A-Za-z]:\\"))continue;
   var file=Path.Combine(p,"node.exe");if(File.Exists(file))return file;
  }
  return null;
 }
 internal CareReport Check(){
  var report=new CareReport{changed=Differences(),canUndo=CanUndo(),active=inUse()};
  if(report.changed.Length!=0){report.issue="files";return report;}
  string node=Node();
  if(node==null){report.issue="runtime";return report;}
  var info=new ProcessStartInfo(node,"\""+Target("Health.cjs")+"\""){
   WorkingDirectory=App,CreateNoWindow=true,UseShellExecute=false,RedirectStandardOutput=true
  };
  info.EnvironmentVariables.Remove("NODE_OPTIONS");info.EnvironmentVariables.Remove("NODE_PATH");
  try{
   using(var p=Process.Start(info)){
    var output=p.StandardOutput.ReadToEndAsync();
    if(!p.WaitForExit(17000)||!output.Wait(1500)||p.ExitCode!=0){report.issue="probe";return report;}
    report.details=new JavaScriptSerializer{MaxJsonLength=8192}.Deserialize<CareProbe>(output.Result);
    if(report.details==null||report.details.last==null)report.issue="probe";
   }
  }catch{report.issue="probe";}
  return report;
 }
}
internal sealed class CareReport {
 public string[] changed; public bool active,canUndo;
 public string issue="";public CareProbe details;
}
internal sealed class CareProbe {
 public string engine{get;set;} public string version{get;set;} public string desktop{get;set;}
 public string alias{get;set;} public string markers{get;set;} public string[] missing{get;set;}
 public bool slider{get;set;} public string theme{get;set;} public Outcome last{get;set;}
}
internal sealed class Outcome {
 public string version{get;set;} public string code{get;set;} public string at{get;set;}
 public string reason{get;set;} public int retries{get;set;}
}
