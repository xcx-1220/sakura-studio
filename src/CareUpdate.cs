using System;
using System.Linq;
using System.IO;
using System.IO.Compression;
using System.Text;
using System.Net;
using System.Collections.Generic;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

// Only called by the explicit update action. No account, cookies or custom headers.
internal sealed class CareUpdate {
 internal static readonly Version Current=new Version("5.3.1.2");
 internal const string Site="https://github.com/xcx-1220/sakura-studio";
 const string Latest="https://api.github.com/repos/xcx-1220/sakura-studio/releases/latest";
 const int MaxZip=100*1024*1024;
 internal Version Version;
 internal string Digest,FileName,Download;
 internal class Asset {public string name{get;set;} public string browser_download_url{get;set;} public string digest{get;set;} public string state{get;set;} public long size{get;set;}}
 internal class Release {public string tag_name{get;set;} public bool? draft{get;set;} public bool? prerelease{get;set;} public Asset[] assets{get;set;}}
 internal static CareUpdate Parse(string data){
  var r=new JavaScriptSerializer{MaxJsonLength=1048576}.Deserialize<Release>(data);
  if(r==null||r.draft!=false||r.prerelease!=false||!Regex.IsMatch(r.tag_name??"",@"\Av\d{1,4}(\.\d{1,4}){3}\z"))throw new InvalidDataException("无法识别正式版本号。");
  var result=new CareUpdate{Version=new Version(r.tag_name.Substring(1))};
  var matches=(r.assets??new Asset[0]).Where(a=>a!=null&&Regex.IsMatch(a.name??"",@"\ASakura-Studio-[\d.]+-Petal-[\d.]+-win-x64\.zip\z")).ToArray();
  if(matches.Length!=1)throw new InvalidDataException("没有唯一的 Windows x64 便携包。");
  var asset=matches[0];var expected=Site+"/releases/download/"+r.tag_name+"/"+asset.name;
  if(asset.state!="uploaded"||asset.size<1||asset.size>MaxZip||asset.browser_download_url!=expected||
     !Regex.IsMatch(asset.digest??"",@"\Asha256:[0-9a-f]{64}\z"))
   throw new InvalidDataException("发布附件的来源或校验值不完整。");
  result.FileName=asset.name;result.Digest=asset.digest.Substring(7);result.Download=expected;return result;
 }
 internal static bool Trusted(Uri uri){
  return uri.IsAbsoluteUri&&uri.Scheme=="https"&&uri.IsDefaultPort&&uri.UserInfo==""&&
   (uri.Host=="github.com"||uri.Host=="api.github.com"||uri.Host=="release-assets.githubusercontent.com"||
    uri.Host=="objects.githubusercontent.com");
 }
 static byte[] Get(string url,int limit,Action<int> progress){
  ServicePointManager.SecurityProtocol|=SecurityProtocolType.Tls12;
  Uri uri=new Uri(url);
  for(int redirects=0;redirects<5;redirects++){
   if(!Trusted(uri))throw new InvalidDataException("更新地址不在允许列表内。");
   var request=(HttpWebRequest)WebRequest.Create(uri);
   request.UserAgent="Sakura-Studio-Maintenance";request.AllowAutoRedirect=false;
   request.UseDefaultCredentials=false;request.Credentials=null;
   request.Timeout=18000;request.ReadWriteTimeout=30000;
   using(var response=(HttpWebResponse)request.GetResponse()){
    int code=(int)response.StatusCode;
    if(code==301||code==302||code==303||code==307||code==308){
     uri=new Uri(uri,response.Headers["Location"]);continue;
    }
    if(code!=200||response.ContentLength>limit)throw new InvalidDataException("更新响应不符合预期。");
    using(var input=response.GetResponseStream())using(var data=new MemoryStream()){
     byte[] block=new byte[65536];int n,last=-1;
     while((n=input.Read(block,0,block.Length))!=0){
      if(data.Length+n>limit)throw new InvalidDataException("更新文件过大。");
      data.Write(block,0,n);
      if(progress!=null&&response.ContentLength>0){
       int value=(int)Math.Min(100,100*data.Length/response.ContentLength);
       if(value!=last){progress(value);last=value;}
      }
     }
     return data.ToArray();
    }
   }
  }
  throw new InvalidDataException("更新链接跳转过多。");
 }
 // GitHub's shared anonymous API quota can be exhausted. Only a versioned
 // checksum from this same repository can stand in for the release digest.
 internal static CareUpdate FromChecksum(string tag,string text){
  if(!Regex.IsMatch(tag??"",@"\Av\d{1,4}(\.\d{1,4}){3}\z"))throw new InvalidDataException("版本号不完整。");
  var matches=Regex.Matches(text,@"(?m)^([a-f0-9]{64})  (Sakura-Studio-[\d.]+-Petal-[\d.]+-win-x64\.zip)\r?$");
  if(matches.Count!=1)throw new InvalidDataException("缺少唯一的发布校验值。");
  var name=matches[0].Groups[2].Value;
  return new CareUpdate{Version=new Version(tag.Substring(1)),FileName=name,Digest=matches[0].Groups[1].Value,
   Download=Site+"/releases/download/"+tag+"/"+name};
 }
 static CareUpdate FromReleasePage(){
  var req=(HttpWebRequest)WebRequest.Create(Site+"/releases/latest");
  req.UserAgent="Sakura-Studio-Maintenance";req.AllowAutoRedirect=false;
  req.Timeout=15000;req.ReadWriteTimeout=15000;req.UseDefaultCredentials=false;
  string tag;
  using(var response=(HttpWebResponse)req.GetResponse()){
   var loc=response.Headers["Location"]??"";
   var prefix=Site+"/releases/tag/";
   if(!loc.StartsWith(prefix,StringComparison.Ordinal))throw new InvalidDataException("无法确认发布页来源。");
   tag=loc.Substring(prefix.Length);
   if(!Regex.IsMatch(tag,@"\Av\d{1,4}(\.\d{1,4}){3}\z"))throw new InvalidDataException("版本号不完整。");
  }
  return FromChecksum(tag,Encoding.ASCII.GetString(Get(Site+"/releases/download/"+tag+"/SHA256SUMS.txt",16384,null)));
 }
 internal static CareUpdate Check(){
  try{return Parse(Encoding.UTF8.GetString(Get(Latest,1048576,null)));}
  catch(WebException ex){
   var response=ex.Response as HttpWebResponse;
   if(response==null)throw;
   var status=(int)response.StatusCode;response.Close();
   if(status!=403&&status!=429)throw;
   return FromReleasePage();
  }
 }
 internal string DownloadTo(string parent,Action<int> progress){
  if(Version<=Current)throw new InvalidOperationException("当前已是最新版。");
  return Unpack(Get(Download,MaxZip,progress),parent);
 }
 internal static string EntryName(string name){
  const string prefix="Sakura-Studio/";
  if(!name.StartsWith(prefix,StringComparison.Ordinal))throw new InvalidDataException("安装包目录异常。");
  string item=name.Substring(prefix.Length);
  if(!Regex.IsMatch(item,@"\A(?:SakuraStudio\.exe|SakuraCare\.exe|使用说明\.txt|原生配色\.cmd|app/(?:[A-Za-z0-9_-]+\.(?:css|cjs)|ShellIcon\.exe|runtime/(?:node\.exe|LICENSE))|离线预览/(?:花笺细节|滑杆动效|桌面工作区)\.html)\z"))
   throw new InvalidDataException("安装包包含不支持的文件，请在发布页核对。");
  return item;
 }
 internal string Unpack(byte[] content,string parent){
  if(content.Length>MaxZip||CareFiles.Hash(content)!=Digest)throw new InvalidDataException("下载校验失败，未安装。");
  parent=Path.GetFullPath(parent);CareFiles.Plain(parent);
  string target=Path.Combine(parent,"Sakura-Studio-v"+Version);
  if(!Directory.Exists(parent)||Directory.Exists(target)||File.Exists(target))throw new IOException("请选择可写入的新目录，原版不会被覆盖。");
  var temp=Path.Combine(parent,".sakura-"+Guid.NewGuid().ToString("N"));
  using(var input=new MemoryStream(content,false))using(var zip=new ZipArchive(input,ZipArchiveMode.Read,false,Encoding.UTF8)){
   long size=0;var entries=new Dictionary<string,ZipArchiveEntry>(StringComparer.OrdinalIgnoreCase);
   if(zip.Entries.Count>64)throw new InvalidDataException("文件数量异常。");
   foreach(var entry in zip.Entries){
    var key=EntryName(entry.FullName);
    if(entries.ContainsKey(key)||entry.Length<1||entry.Length>200*1024*1024||(size+=entry.Length)>260*1024*1024)throw new InvalidDataException("文件大小或名称异常。");
    entries.Add(key,entry);
   }
   foreach(string name in new[]{"SakuraStudio.exe","SakuraCare.exe","app/runtime/node.exe","app/runtime/LICENSE","app/ShellIcon.exe","app/Health.cjs","app/Check.cjs","app/Launch.cjs","app/Design.cjs","app/Session.cjs","app/Content.cjs","app/Bloom.css","app/Desktop.css","app/Pages.css","app/spring.css","app/Transitions.css"})
    if(!entries.ContainsKey(name))throw new InvalidDataException("安装包组件不完整。");
   if(Directory.Exists(temp))throw new IOException("临时目录已存在。");
   Directory.CreateDirectory(temp);CareFiles.Plain(temp);
   foreach(var item in entries){
    string file=Path.GetFullPath(Path.Combine(temp,item.Key.Replace('/','\\')));
    if(!file.StartsWith(temp+"\\",StringComparison.OrdinalIgnoreCase))throw new InvalidDataException("文件位置异常。");
    Directory.CreateDirectory(Path.GetDirectoryName(file));
    CareFiles.Plain(Path.GetDirectoryName(file));
    using(var dest=new FileStream(file,FileMode.CreateNew,FileAccess.Write))using(var stream=item.Value.Open()){
     byte[] buf=new byte[65536];int n;
     while((n=stream.Read(buf,0,buf.Length))!=0){
      if(dest.Length+n>item.Value.Length)throw new InvalidDataException("文件超出预期大小。");
      dest.Write(buf,0,n);
     }
     if(dest.Length!=item.Value.Length)throw new InvalidDataException("文件不完整。");
    }
   }
   if(Path.GetDirectoryName(temp)!=Path.GetDirectoryName(target))throw new IOException("目标目录不匹配。");
   Directory.Move(temp,target);
  }
  return target;
 }
}
