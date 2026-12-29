using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Text;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using System.Linq;
using System.Diagnostics;
using System.Web.Script.Serialization;
using Microsoft.Win32;

public class Snapshot {
 public string path, hash;
 public Dictionary<string,string> fields;
}
public class Studio:Form {
 static string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"SakuraStudio2");
 static string home=Environment.GetEnvironmentVariable("CODEX_HOME");
 static string config=Path.Combine(String.IsNullOrWhiteSpace(home)?Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),".codex"):home,"config.toml");
 static string original=Path.Combine(root,"original.json");
 static JavaScriptSerializer js=new JavaScriptSerializer();
 static UTF8Encoding utf=new UTF8Encoding(false,true);
 static string[] keys={"appearanceTheme","appearanceLightCodeThemeId","appearanceLightChromeTheme","appearanceDarkCodeThemeId","appearanceDarkChromeTheme"};
 static string[] labels={"主背景","正文","强调色","代码新增","代码删除","技能"};
 static string[] presets={"FFEDF4 57384A BD3975 407560 BE365D A04482","FFFAEF 493F48 A63D58 4A7154 B4334C 795991","302334 FFEAF4 FF9CC7 A3DFBD FF9AAB D4B4FF"};
 static string digest(string s){using(var sha=System.Security.Cryptography.SHA256.Create())return BitConverter.ToString(sha.ComputeHash(utf.GetBytes(s)));}
 static void Check(bool valid,string why){if(!valid)throw new Exception(why);}
 // Restrict changes to known scalar assignments and dedicated theme tables.
 // Only split dots outside quoted keys. Never interpret a path as a table.
 static string Section(string t){
  bool array=t.StartsWith("[[",StringComparison.Ordinal);
  int i=array?2:1;var parts=new List<string>();
  string msg="表头格式暂不支持，请使用复制导入码。";
  while(true){
   while(i<t.Length&&Char.IsWhiteSpace(t[i]))i++;
   Check(i<t.Length,msg);
   char q=t[i];string key;
   if(q=='"'||q==39){
    int start=++i;
    while(i<t.Length&&t[i]!=q){
     if(q=='"'&&t[i]=='\\'){
      Check(parts.Count>0&&parts[0]!="desktop","带转义的桌面表名无法确认，请使用导入码。");
      i++;
     }
     i++;
    }
    Check(i<t.Length,msg);key=t.Substring(start,i-start);i++;
   }else{
    int start=i;
    while(i<t.Length&&(Char.IsLetterOrDigit(t[i])||t[i]=='-'||t[i]=='_'))i++;
    Check(i>start,msg);key=t.Substring(start,i-start);
   }
   parts.Add(key);
   while(i<t.Length&&Char.IsWhiteSpace(t[i]))i++;
   Check(i<t.Length,msg);
   if(t[i]=='.'){i++;continue;}
   Check(t[i++]==']',msg);
   if(array)Check(i<t.Length&&t[i++]==']',msg);
   Check(i==t.Length||t.Substring(i).TrimStart().StartsWith("#"),msg);
   break;
  }
  if(parts[0]!="desktop")return "";
  Check(!array,"桌面数组表暂不支持，请用导入码。");
  if(parts.Count>1&&!keys.Contains(parts[1]))return "";
  Check(parts.All(x=>!x.Contains(".")),msg);
  return String.Join(".",parts);
 }
 // Count only delimiters outside strings and comments.
 static int Depth(string t,int depth){
  char q=(char)0;
  for(int i=0;i<t.Length;i++){
   char c=t[i];
   if(q!=0){
    if(c==q)q=(char)0;
    else if(q=='"'&&c=='\\')i++;
   }else if(c=='#')break;
   else if(c=='"'||c==39)q=c;
   else if(c=='['||c=='{')depth++;
   else if(c==']'||c=='}')depth--;
   Check(depth>=0,"配置括号不配对，请使用导入码。");
  }
  Check(q==0,"多行字符串暂不支持，请使用导入码。");
  return depth;
 }
 static Match Assignment(string t){
  return Regex.Match(t,@"^(?<q>[""']?)(?<key>[a-zA-Z0-9_-]+)\k<q>\s*=\s*(?<value>.+)$");
 }
 static string Edit(string s,Dictionary<string,string> put,out Dictionary<string,string> before){
  before=new Dictionary<string,string>();string nl=s.Contains("\r\n")?"\r\n":"\n";
  Check(!s.Contains("\"\"\"")&&!s.Contains("'''")&&!s.Contains("\0"),"多行字符串或编码不支持，改用复制导入码。");
  bool inRoot=true;string section="",nested=null;int at=-1,depth=0;var seen=new HashSet<string>();var kept=new List<string>();var blocks=new Dictionary<string,StringBuilder>();
  foreach(string line in Regex.Split(s,"(?<=\\n)")){
   if(line.Length==0)continue;
   string t=line.Trim();
   if(depth>0){
    depth=Depth(t,depth);
    if(nested==null)kept.Add(line);else blocks[nested].Append(line);
    continue;
   }
   if(t.StartsWith("[")){
    inRoot=false;section=Section(t);nested=null;
    if(section=="desktop"){Check(at<0,"重复 desktop 区域");at=kept.Count+1;}
    if(section.StartsWith("desktop.")){
     string k=section.Split('.')[1];
     if(keys.Contains(k)&&put.ContainsKey(k)){
      Check(k.EndsWith("ChromeTheme")&&(section=="desktop."+k||section=="desktop."+k+".fonts"||section=="desktop."+k+".semanticColors"),"未知外观子表，请用导入码。");
      Check(seen.Add(section),"外观子表重复，请使用导入码。");
      nested=k;
     }
    }
   }else{
    if(inRoot)Check(!Regex.IsMatch(t,@"^(?:desktop|""desktop""|'desktop')\s*(?:\.|=)")&&!(t.StartsWith("\"")&&t.Split('=')[0].Contains("\\")),"根级桌面键可能冲突，请使用导入码。");
    depth=Depth(t,0);
   }
   if(nested!=null){if(!blocks.ContainsKey(nested))blocks[nested]=new StringBuilder();blocks[nested].Append(line);continue;}
   if(section=="desktop"&&t.Length>0&&!t.StartsWith("#")&&!t.StartsWith("[")){
    Match m=Assignment(t);Check(m.Success,"desktop 内存在复杂配置，请用导入码。");
    string k=m.Groups["key"].Value;
    if(put.ContainsKey(k)){
     Check(!before.ContainsKey(k)&&depth==0,"外观字段重复或跨行，请使用导入码。");
     before[k]=line;continue;
    }
   }
   kept.Add(line);
  }
  Check(depth==0,"配置括号未闭合，未写入。");
  foreach(var b in blocks){Check(!before.ContainsKey(b.Key),"外观字段重复");before[b.Key]=b.Value.ToString();}
  foreach(var k in put.Keys)if(!before.ContainsKey(k))before[k]="";
  Check(at>=0,"未找到 [desktop]，请先在客户端手动保存一次自定义主题，或使用导入码。");
  string head=String.Concat(kept.Take(at)),tail=String.Concat(kept.Skip(at));if(!head.EndsWith("\n"))head+=nl;
  var result=new StringBuilder(head);
  foreach(var p in put){
   Check(keys.Contains(p.Key),"未知字段");string v=p.Value;if(String.IsNullOrEmpty(v))continue;
   bool isTable=v.TrimStart().StartsWith("[");
   if(isTable){
    Check(p.Key.EndsWith("ChromeTheme"),"备份类型不匹配");
    int level=0;var headers=new HashSet<string>();
    foreach(string l in v.Split('\n')){
     if(level==0&&l.TrimStart().StartsWith("[")){
      string name=Section(l.Trim()),prefix="desktop."+p.Key;
      Check(headers.Add(name)&&(name==prefix||name==prefix+".fonts"||name==prefix+".semanticColors"),"备份表不匹配");
     }else level=Depth(l,level);
    }
    Check(level==0,"备份表不完整");continue;
   }
   string scalar=v.TrimEnd('\r','\n');
   Check(!scalar.Contains("\n")&&!scalar.Contains("\r")&&Assignment(scalar.Trim()).Groups["key"].Value==p.Key&&Depth(scalar,0)==0,"备份格式异常");
   result.Append(v.TrimEnd('\r','\n')).Append(nl);
  }
  result.Append(tail);
  foreach(var p in put)if(p.Value.TrimStart().StartsWith("[")){if(result[result.Length-1]!='\n')result.Append(nl);result.Append(p.Value.TrimEnd('\r','\n')).Append(nl);}
  return result.ToString();
 }
 static Snapshot Snap(string path,Dictionary<string,string> fields){
  return new Snapshot{path=path,fields=fields,hash=digest(path+js.Serialize(fields))};
 }
 static void SaveNew(string file,string data){
  using(var stream=new FileStream(file,FileMode.CreateNew,FileAccess.Write,FileShare.None)){byte[] b=utf.GetBytes(data);stream.Write(b,0,b.Length);stream.Flush(true);}
 }
 static void Write(string file,Dictionary<string,string> changes,bool restore,string folder,Func<string,bool> confirm=null){
  Check(Regex.IsMatch(file,@"^[a-zA-Z]:[\\/]")&&!Regex.IsMatch(file,@"[\\/]\.{1,2}[\\/]"),"仅支持本地绝对路径，请使用导入码。");
  Check(Path.IsPathRooted(file),"配置路径不是绝对路径。");var info=new FileInfo(file);Check(info.Exists&&info.Length<4194304&&(info.Attributes&FileAttributes.ReparsePoint)==0,"找不到普通配置文件，或文件过大。请使用导入码。");
  byte[] bytes=File.ReadAllBytes(file);string s=utf.GetString(bytes);string bom=s.StartsWith("\uFEFF",StringComparison.Ordinal)?"\uFEFF":"";s=s.Substring(bom.Length);
  Dictionary<string,string> old;string updated=Edit(s,changes,out old);
  if(updated==s){if(confirm!=null)MessageBox.Show("配置已经一致，无需写入。");return;}
  var all=keys.ToDictionary(k=>k,k=>"");Dictionary<string,string> baseline;Edit(s,all,out baseline);
  Dictionary<string,string> verify;
  var empty=changes.Keys.ToDictionary(k=>k,k=>"");
  Check(Edit(s,empty,out verify)==Edit(updated,empty,out verify),"检测到外观之外的改动，已取消。");
  Edit(updated,all,out verify);
  Check(keys.All(k=>verify[k].TrimEnd('\r','\n')==(changes.ContainsKey(k)?changes[k]:baseline[k]).TrimEnd('\r','\n')),"主题写入预检未通过，已取消。");
  Check(utf.GetByteCount(bom+updated)<4194304,"修改后配置过大，已取消。");
  if(confirm!=null&&!confirm(Diff(file,baseline,changes)))return;
  Check(File.ReadAllBytes(file).SequenceEqual(bytes),"确认期间配置已更改，请重新核对。");
  string backup=js.Serialize(Snap(file,baseline));string first=Path.Combine(folder,"original.json");
  if(File.Exists(first)){if(!restore)ReadSnap(first,file);}else SaveNew(first,backup);
  SaveNew(Path.Combine(folder,"history-"+Guid.NewGuid().ToString("N")+".json"),backup);
  string tmp=file+".sakura-"+Guid.NewGuid().ToString("N");
  try{SaveNew(tmp,bom+updated);Check(File.ReadAllBytes(file).SequenceEqual(bytes),"配置刚刚被修改，请重试。");File.Replace(tmp,file,null);}
  finally{if(File.Exists(tmp))File.Delete(tmp);}
 }
 static Snapshot ReadSnap(string path,string file){
  var a=js.Deserialize<Snapshot>(File.ReadAllText(path,utf));Check(a!=null&&a.fields!=null&&a.fields.Values.All(x=>x!=null)&&a.path==file&&a.hash==Snap(a.path,a.fields).hash&&a.fields.Count==keys.Length&&keys.All(k=>a.fields.ContainsKey(k)),"备份路径或校验不匹配");return a;
 }
 // Only display known appearance tokens. Never show unrelated lines or comments.
 static string Summary(string k,string v){
  if(String.IsNullOrWhiteSpace(v))return "未设置";
  if(!k.EndsWith("ChromeTheme")){
   var m=Regex.Match(v,@"=\s*['""]([a-zA-Z0-9_. -]{1,48})['""]");
   return m.Success?m.Groups[1].Value:"已设置";
  }
  var parts=new List<string>();
  string[] names={"surface","ink","accent","diffAdded","diffRemoved","skill","contrast","opaqueWindows","accentSource"};
  for(int i=0;i<names.Length;i++){
   var m=Regex.Match(v,@"\b"+names[i]+@"\s*=\s*['""]?(#[a-fA-F0-9]{6}|\d{1,3}|true|false|chatgpt|custom)\b");
   if(m.Success)parts.Add((i<6?labels[i]:i==6?"对比度":i==7?"不透明":"强调来源")+" "+m.Groups[1].Value);
  }
  return parts.Count==0?"已有自定义主题":String.Join("  ",parts);
 }
 static string Diff(string file,Dictionary<string,string> old,Dictionary<string,string> map){
  var b=new StringBuilder(file+"\r\n");
  foreach(string k in keys)if(map.ContainsKey(k)&&old[k].TrimEnd()!=map[k].TrimEnd()){
   b.Append("\r\n"+k+"\r\n原  "+Summary(k,old[k])+"\r\n新  "+Summary(k,map[k])+"\r\n");
  }
  return b.ToString();
 }
 static Dictionary<string,string> Current(){
  Check(Regex.IsMatch(config,@"^[a-zA-Z]:[\\/]"),"仅支持本地路径");
  var info=new FileInfo(config);
  Check(info.Exists&&info.Length<4194304&&(info.Attributes&FileAttributes.ReparsePoint)==0,"配置缺失、链接或过大");
  Dictionary<string,string> result;
  Edit(utf.GetString(File.ReadAllBytes(config)).TrimStart('\uFEFF'),keys.ToDictionary(k=>k,k=>""),out result);
  return result;
 }
 static double Luminance(Color c){
  Func<double,double> f=v=>v<=.04045?v/12.92:Math.Pow((v+.055)/1.055,2.4);
  return .2126*f(c.R/255d)+.7152*f(c.G/255d)+.0722*f(c.B/255d);
 }
 static void Test(){
  string dir=Path.Combine(Path.GetTempPath(),"SakuraCheck-"+Guid.NewGuid().ToString("N"));Directory.CreateDirectory(dir);
  try{string f=Path.Combine(dir,"sample.toml");string s="model = \"test\"\r\n[desktop]\r\nother = 123\r\nappearanceTheme = \"system\"\r\n[desktop.appearanceLightChromeTheme]\r\nink = \"#000000\"\r\n[desktop.appearanceLightChromeTheme.fonts]\r\nui = \"Arial\"\r\n[projects.'D:\\Demo']\r\ntrust_level = \"trusted\"\r\n";
   s=s.Replace("[desktop]", "['desktop']").Replace("[desktop.appearanceLightChromeTheme]", "[\"desktop\".'appearanceLightChromeTheme']").Replace("Demo","desktop\\Demo");
   Check(Section("[\"desktop\"]")=="desktop"&&Section("[projects.'D:\\desktop\\Demo']")==""&&Section("[\"desktop.other\"]")=="","exact section");
   SaveNew(f,s);var m=new Dictionary<string,string>{{keys[0],"appearanceTheme = \"light\""},{keys[2],keys[2]+" = { ink = \"#456789\" }"}};
   Write(f,m,false,dir);string a=File.ReadAllText(f);Check(a.StartsWith("model =",StringComparison.Ordinal)&&a.Contains("#456789")&&!a.Contains("Arial")&&a.Contains("other = 123"),"apply");
   File.AppendAllText(f,"# new comment\r\n");Write(f,ReadSnap(Path.Combine(dir,"original.json"),f).fields,true,dir);
   string b=File.ReadAllText(f);Check(b.Contains("[projects.'D:\\desktop\\Demo']")&&b.Contains("[\"desktop\".'appearanceLightChromeTheme']")&&b.Contains("Arial")&&b.Contains("# new comment")&&b.Contains("system")&&!b.Contains("#456789")&&b.Contains("trust_level"),"restore");
   Dictionary<string,string> temp;
   bool refused=false;try{Edit("[other]\nkey=1",m,out temp);}catch{refused=true;}Check(refused,"missing table");
   string repeated=Edit(a,m,out temp);Check(repeated==a,"idempotence");
   string light="[desktop]\nappearanceLightChromeTheme = { ink = \"#000000\" }\n";
   string changed=Edit(light,m,out temp);Check(changed.Contains("#456789")&&!changed.Contains("#000000"),"inline");
   string path="[projects.\"D:\\\\desktop\\\\[demo].dir\"] # ]\ntrust_level='trusted'\n";
   string extra="list = [\n [1,2], # [\n [3,4]\n]\n[[servers]]\nname='test'\n";
   string quoted="[desktop]\n  \"appearanceTheme\" = 'system' # note\n"+extra+path;
   string next=Edit(quoted,m,out temp);
   Check(next.Contains(extra+path)&&!next.Contains("'system'"),"array and path");
   var previous=temp;
   Check(Edit(next,previous,out temp)==quoted,"quoted scalar restore");
   foreach(string bad in new[]{"[desktop]\n[desktop]\n","[desktop]\nappearanceTheme='a'\n'appearanceTheme'='b'\n","[desktop]\nlist=[\n","[desktop]\nappearanceLightChromeTheme={\nink='test'\n}\n","[desktop]\n[desktop.appearanceLightChromeTheme.other]\n"}){
    refused=false;try{Edit(bad,m,out temp);}catch{refused=true;}Check(refused,"invalid input");
   }
   refused=false;try{PaletteContrast(presets[0].Split(' '));}catch{refused=true;}Check(refused,"partial palette");
   string other=Path.Combine(dir,"other.toml");SaveNew(other,"\uFEFF"+quoted);
   string sub=Directory.CreateDirectory(Path.Combine(dir,"backups")).FullName;
   try{
    Write(other,m,false,sub);
    Write(other,ReadSnap(Path.Combine(sub,"original.json"),other).fields,true,sub);
    Check(File.ReadAllBytes(other).SequenceEqual(utf.GetBytes("\uFEFF"+quoted)),"BOM restore");
    File.WriteAllText(other,"[desktop]\nlist=[\n",utf);
    byte[] prior=File.ReadAllBytes(other);
    refused=false;try{Write(other,m,false,sub);}catch{refused=true;}
    Check(refused&&prior.SequenceEqual(File.ReadAllBytes(other)),"unchanged on error");
   }finally{foreach(string item in Directory.GetFiles(sub))File.Delete(item);Directory.Delete(sub);}
   Check(Section("[desktop.'appearanceTheme.extra']")=="","quoted dot");
   string sample=Path.Combine(dir,"花间 [样本].toml");
   string initial="[desktop]\nother=2\n[projects.'D:\\画室\\[demo]']\n# 保留\n";
   SaveNew(sample,initial);
   string folder=Directory.CreateDirectory(Path.Combine(dir,"test3")).FullName;
   try{
    var lightMap=Build(presets[0].Split(' ').Select(x=>"#"+x).ToArray(),"light",48,true,false);
    var darkMap=Build(presets[2].Split(' ').Select(x=>"#"+x).ToArray(),"dark",58,true,true);
    bool asked=false;
    Write(sample,lightMap,false,folder,d=>{asked=d.Contains(sample)&&d.Contains("#BD3975")&&!d.Contains("other");return false;});
    Check(asked&&File.ReadAllText(sample)==initial&&!Directory.GetFiles(folder).Any(),"cancel");
    refused=false;try{Write(sample,lightMap,false,folder,d=>{File.AppendAllText(sample,"# change\n");return true;});}catch{refused=true;}
    Check(refused&&File.ReadAllText(sample)==initial+"# change\n"&&!Directory.GetFiles(folder).Any(),"concurrent edit");
    File.WriteAllText(sample,initial,utf);
    Write(sample,lightMap,false,folder);
    Write(sample,lightMap,false,folder);
    Check(Directory.GetFiles(folder).Length==2,"repeat backup");
    Write(sample,darkMap,false,folder);
    string both=File.ReadAllText(sample);
    Check(both.Contains("#BD3975")&&both.Contains("#FF9CC7")&&both.Contains("\"chatgpt\"")&&both.Contains("画室"),"switch");
    var first=Path.Combine(folder,"original.json");
    Write(sample,ReadSnap(first,sample).fields,true,folder);
    Check(File.ReadAllText(sample)==initial,"restore both");
    File.AppendAllText(first,"!");
    refused=false;try{Write(sample,lightMap,false,folder);}catch{refused=true;}
    Check(refused&&File.ReadAllText(sample)==initial,"broken backup");
   }finally{foreach(string item in Directory.GetFiles(folder))File.Delete(item);Directory.Delete(folder);}
  }finally{foreach(var f in Directory.GetFiles(dir))File.Delete(f);Directory.Delete(dir);}
 }
 ComboBox choices=new ComboBox();TextBox[] colors=new TextBox[6];Button[] chips=new Button[6];CheckBox account=new CheckBox(),dark=new CheckBox(),solid=new CheckBox();NumericUpDown contrast=new NumericUpDown();Label status=new Label(),preview=new Label(),bubble=new Label(),detect=new Label();Panel canvas=new Panel();List<string> files=new List<string>();bool loading=false;
 T Add<T>(Control host,T c,string caption,int x,int y,int w,int h)where T:Control{c.Text=caption;c.SetBounds(x,y,w,h);host.Controls.Add(c);return c;}
 Button Btn(string t,int x,int y,int w,Action action){var b=Add(this,new Button(),t,x,y,w,37);b.FlatStyle=FlatStyle.Flat;b.FlatAppearance.BorderSize=0;b.BackColor=Color.FromArgb(249,222,235);b.Click+=delegate{try{action();}catch(Exception ex){MessageBox.Show(ex.Message,"花间画室");}};return b;}
 string C(int i){string s=colors[i].Text.Trim().ToUpperInvariant();Check(Regex.IsMatch(s,"^#[A-F0-9]{6}$"),"请输入 # 加六位色号。");return s;}
 void PaintSample(){if(loading)return;try{
  for(int i=0;i<6;i++)chips[i].BackColor=ColorTranslator.FromHtml(C(i));
  canvas.BackColor=chips[0].BackColor;preview.ForeColor=chips[1].BackColor;bubble.BackColor=chips[2].BackColor;bubble.ForeColor=bubble.BackColor.GetBrightness()>.62?Color.Black:Color.White;
  for(int i=3;i<6;i++)canvas.Controls["s"+i].ForeColor=chips[i].BackColor;
  double bg=Luminance(canvas.BackColor),fg=Luminance(preview.ForeColor);
  double ratio=(Math.Max(bg,fg)+.05)/(Math.Min(bg,fg)+.05);
  status.Text="纯色正文对比度 "+ratio.ToString("F2")+" : 1"+(ratio<4.5?"  ·  建议提高到 4.5 以上":"")+"     "+(account.Checked?"跟随账户，色块仅显示备用色":"自定义强调色")+"   ·   预览不代表客户端实测";
 }catch{status.Text="色号示例：#BD3975";}}
 static int PaletteContrast(string[] v){
  int n=0;
  Check((v.Length==9||(v.Length==10&&v[9]=="chatgpt"))&&v.Take(6).All(x=>Regex.IsMatch(x,@"\A[0-9a-fA-F]{6}\z"))&&(v[6]=="light"||v[6]=="dark")&&(v[7]=="true"||v[7]=="false")&&Int32.TryParse(v[8],out n)&&n>=0&&n<=100,"配色内容不完整");
  return n;
 }
 int lastChoice=-1;
 void LoadChoice(){
  int i=choices.SelectedIndex;if(i<0||loading)return;loading=true;
  try{
   string[] v=i<3?presets[i].Split(' '):File.ReadAllLines(files[i-3],utf);
   int n=i<3?new int[]{48,40,58}[i]:PaletteContrast(v);
   for(int j=0;j<6;j++)colors[j].Text="#"+v[j];
   dark.Checked=i==2||(i>=3&&v[6]=="dark");solid.Checked=i<3||v[7]=="true";account.Checked=v.Length==10;contrast.Value=n;lastChoice=i;
  }catch{choices.SelectedIndex=lastChoice;status.Text="主题格式异常，已保留先前配色。";return;}finally{loading=false;}PaintSample();
 }
 void RefreshList(){choices.Items.Clear();files.Clear();choices.Items.AddRange(new string[]{"樱花粉 · 春日信笺","奶油白 · 午后画室","夜樱 · 暮色画稿"});foreach(string f in Directory.GetFiles(root,"*.palette").OrderBy(f=>f)){files.Add(f);choices.Items.Add(Path.GetFileNameWithoutExtension(f));}choices.SelectedIndex=0;}
 void Save(){using(var d=new SaveFileDialog()){d.InitialDirectory=root;d.Filter="本地配色|*.palette";d.FileName="我的配色-"+DateTime.Now.ToString("MMdd-HHmmss");if(d.ShowDialog()!=DialogResult.OK)return;Check(String.Equals(Path.GetDirectoryName(d.FileName),root,StringComparison.OrdinalIgnoreCase)&&Path.GetExtension(d.FileName)==".palette","请保存在默认主题目录，扩展名为 .palette。");var v=Enumerable.Range(0,6).Select(i=>C(i).Substring(1)).Concat(new[]{Mode(),Bool(),contrast.Value.ToString()});if(account.Checked)v=v.Concat(new[]{"chatgpt"});SaveNew(d.FileName,String.Join("\r\n",v));RefreshList();choices.SelectedIndex=files.FindIndex(f=>String.Equals(f,d.FileName,StringComparison.OrdinalIgnoreCase))+3;}}
 string Mode(){return dark.Checked?"dark":"light";}string Bool(){return solid.Checked?"true":"false";}
 string Native(){return "codex-theme-v1:"+js.Serialize(new{codeThemeId="codex",theme=new{accent=C(2),accentSource=account.Checked?"chatgpt":"custom",contrast=(int)contrast.Value,fonts=new{code="Cascadia Mono, Consolas, monospace",ui="Microsoft YaHei UI, Segoe UI, sans-serif"},ink=C(1),opaqueWindows=solid.Checked,semanticColors=new{diffAdded=C(3),diffRemoved=C(4),skill=C(5)},surface=C(0)},variant=Mode()});}
 static Dictionary<string,string> Build(string[] c,string mode,int level,bool opaque,bool follow){int i=mode=="dark"?3:1;var fields=new Dictionary<string,string>();fields[keys[0]]=keys[0]+" = \""+mode+"\"";fields[keys[i]]=keys[i]+" = \"codex\"";fields[keys[i+1]]=keys[i+1]+" = { accent = \""+c[2]+"\", accentSource = \""+(follow?"chatgpt":"custom")+"\", contrast = "+level+", fonts = { code = \"Cascadia Mono, Consolas, monospace\", ui = \"Microsoft YaHei UI, Segoe UI, sans-serif\" }, ink = \""+c[1]+"\", opaqueWindows = "+(opaque?"true":"false")+", semanticColors = { diffAdded = \""+c[3]+"\", diffRemoved = \""+c[4]+"\", skill = \""+c[5]+"\" }, surface = \""+c[0]+"\" }";return fields;}
 Dictionary<string,string> Theme(){return Build(Enumerable.Range(0,6).Select(C).ToArray(),Mode(),(int)contrast.Value,solid.Checked,account.Checked);}
 static void RequireClosed(){
  foreach(string id in new[]{"ChatGPT","Codex"})foreach(var p in Process.GetProcessesByName(id))using(p){if(p.SessionId==Process.GetCurrentProcess().SessionId)throw new Exception("请保存工作并完全退出 ChatGPT、Codex（含同名命令行进程），然后重试。程序不会强制关闭它们。");}
 }
 void Apply(string backup){
  RequireClosed();
  var map=backup==null?Theme():ReadSnap(backup,config).fields;
  bool confirmed=false;
  Write(config,map,backup!=null,root,delta=>{
   string warning=backup==null?"将替换当前明暗模式对应的整套主题，包括界面和代码字体，使用 codex 代码主题。":"恢复备份中的明暗模式及两套主题（含字体）。";
   if(MessageBox.Show(delta+"\r\n"+warning+"\r\n以上为配色摘要。字段顺序、字体或注释也可能改变。先保存外观备份，继续吗？","确认外观变更",MessageBoxButtons.YesNo,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return false;
   RequireClosed();confirmed=true;return true;
  });
  Scan();
  if(confirmed)status.Text="已保存外观备份并写入配置。请重开客户端核对实际效果。";
 }
 void Compare(){
  var current=Current();var map=Theme();
  string details=Diff(config,current,map);
  MessageBox.Show(details+(details==config+"\r\n"?"\r\n所选配色、代码主题和明暗模式与文件一致。":"\r\n以字段文本比较，字体、注释或排版也会产生差异。")+
   "\r\n只读检查，不能判断客户端正在显示的颜色。","对照本机配置");
 }
 // Read only the palette subset, without applying supplied fonts or code themes.
 void ReadCode(string input){
  const string prefix="codex-theme-v1:";
  string text=input.Trim();
  Check(text.Length<=16384&&text.StartsWith(prefix,StringComparison.Ordinal),"需要客户端原生主题码");
  text=text.Substring(prefix.Length);
  if(!text.StartsWith("{"))text=Uri.UnescapeDataString(text);
  var obj=(Dictionary<string,object>)js.DeserializeObject(text);
  var theme=(Dictionary<string,object>)obj["theme"];
  var semantic=(Dictionary<string,object>)theme["semanticColors"];
  string[] hex={(string)theme["surface"],(string)theme["ink"],(string)theme["accent"],(string)semantic["diffAdded"],(string)semantic["diffRemoved"],(string)semantic["skill"]};
  string variant=(string)obj["variant"],source=theme.ContainsKey("accentSource")?(string)theme["accentSource"]:"custom";
  int level=(int)theme["contrast"];bool opaque=(bool)theme["opaqueWindows"];
  Check(hex.All(x=>Regex.IsMatch(x,@"\A#[0-9a-fA-F]{6}\z"))&&(variant=="light"||variant=="dark")&&(source=="chatgpt"||source=="custom")&&level>=0&&level<=100,"主题值异常");
  loading=true;
  try{
   choices.SelectedIndex=lastChoice=-1;
   for(int i=0;i<6;i++)colors[i].Text=hex[i];
   contrast.Value=level;dark.Checked=variant=="dark";solid.Checked=opaque;account.Checked=source=="chatgpt";
  }finally{loading=false;}
  PaintSample();
 }
 void PasteCode(){
  using(var dialog=new Form{Text="读取客户端导出的主题码",Font=Font,ClientSize=new Size(610,244),StartPosition=FormStartPosition.CenterParent}){
   Add(dialog,new Label(),"仅提取配色、明暗、对比度和不透明设置。字体与代码主题沿用画室默认。",16,16,580,48);
   var input=Add(dialog,new TextBox(),"",16,68,575,120);input.Multiline=true;input.MaxLength=16384;input.Height=115;
   var ok=Add(dialog,new Button(),"读取配色",454,195,137,36);ok.DialogResult=DialogResult.OK;
   if(dialog.ShowDialog(this)==DialogResult.OK){
    try{ReadCode(input.Text);}catch{MessageBox.Show("无法识别原生主题码，请核对内容。");}
   }
  }
 }
 Button apply;
 void Scan(){
  string found="";try{using(var reg=Registry.CurrentUser.OpenSubKey(@"Software\Classes\Local Settings\Software\Microsoft\Windows\CurrentVersion\AppModel\Repository\Packages"))if(reg!=null)foreach(string n in reg.GetSubKeyNames())if(Regex.IsMatch(n,@"^OpenAI\.(Codex|ChatGPT)_",RegexOptions.IgnoreCase))found+=String.Join(" ",n.Split('_').Take(2))+"  ";}catch{}
  var running=new HashSet<string>();
  foreach(string id in new[]{"ChatGPT","Codex"})foreach(var proc in Process.GetProcessesByName(id))using(proc){
   string name=id;
   try{
    string exe=proc.MainModule.FileName;
    if(exe.IndexOf(@"\OpenAI.Codex_",StringComparison.OrdinalIgnoreCase)>=0)
     name=id=="ChatGPT"?"ChatGPT（Codex 桌面）":"Codex 组件";
   }catch{}
   running.Add(name);
  }
  if(running.Count>0)found+=String.Join("、",running)+" 运行中";
  bool available=false;string note;
  try{var d=Current();available=d.Values.Any(v=>v!="");note=available?"模式 "+Summary(keys[0],d[keys[0]]):"未发现外观字段，请先导入";}catch{note="配置不可识别，仅可复制导入码";}
  apply.Enabled=available;
  detect.Text=(found==""?"未识别商店包或运行中的客户端":found)+"\r\n"+note+"  ·  "+config;
 }
 Studio(){
  Directory.CreateDirectory(root);Text="Sakura Studio  5.3  /  花间画室";Font=new Font("Microsoft YaHei UI",10);BackColor=Color.FromArgb(255,248,250);ForeColor=Color.FromArgb(83,48,68);ClientSize=new Size(872,706);AutoScaleMode=AutoScaleMode.Dpi;StartPosition=FormStartPosition.CenterScreen;FormBorderStyle=FormBorderStyle.FixedSingle;MaximizeBox=false;AutoScroll=true;
  Add(this,new Label(),"花间画室    /    5.3 增强版",26,18,485,44).Font=new Font(Font.FontFamily,19,FontStyle.Bold);
  Btn("对照本机配色",546,24,164,Compare);Btn("重新检测",721,24,122,Scan);Add(this,detect,"",28,68,818,51);detect.AutoEllipsis=true;
  Btn("读入主题码",216,126,122,PasteCode);Add(this,choices,"",28,128,182,34);choices.DropDownStyle=ComboBoxStyle.DropDownList;choices.SelectedIndexChanged+=delegate{LoadChoice();};
  for(int i=0;i<6;i++){int j=i,y=173+i*40;Add(this,new Label(),labels[i],30,y+3,90,28);colors[i]=Add(this,new TextBox(),"",127,y,134,29);colors[i].MaxLength=7;colors[i].TextChanged+=delegate{PaintSample();};chips[i]=Btn("",274,y,64,delegate{using(var d=new ColorDialog()){d.FullOpen=true;d.Color=chips[j].BackColor;if(d.ShowDialog()==DialogResult.OK)colors[j].Text="#"+(d.Color.ToArgb()&0xffffff).ToString("X6");}});chips[i].Height=28;}
  Add(this,dark,"深色",28,417,72,30);Add(this,solid,"不透明",101,417,86,30);Add(this,new Label(),"对比度",190,422,62,30);Add(this,contrast,"",256,417,80,30);
  Add(this,canvas,"",365,128,478,320);Add(canvas,preview,"春日画室    /    预览\r\n\r\n今天，想画些什么？",23,22,420,89).Font=new Font(Font.FontFamily,14,FontStyle.Bold);
  Add(canvas,bubble,"   先画窗边的那一小片光。   ",195,117,258,44).TextAlign=ContentAlignment.MiddleCenter;
  for(int i=3;i<6;i++)Add(canvas,new Label(),new[]{"+   加入樱花粉","−   移除旧颜色","✦   Skill   ·   整理画稿"}[i-3],25,185+(i-3)*36,423,29).Name="s"+i;
  Add(this,status,"",28,454,818,28);
  Btn("另存主题",28,489,125,Save);Btn("复制导入码",162,489,141,delegate{Clipboard.SetText(Native());status.Text="已复制，在客户端的外观设置中导入。";});
  apply=Btn("写入桌面配色",312,489,162,delegate{Apply(null);});apply.BackColor=Color.FromArgb(163,44,93);apply.ForeColor=Color.White;
  Btn("恢复原始外观",484,489,174,delegate{Check(File.Exists(original),"还没有首次应用备份。");Apply(original);});
  Btn("恢复历史版本",668,489,175,delegate{using(var d=new OpenFileDialog()){d.InitialDirectory=root;d.Filter="历史备份|history-*.json";if(d.ShowDialog()==DialogResult.OK){Check(Path.GetDirectoryName(d.FileName)==root&&Path.GetFileName(d.FileName).StartsWith("history-"),"仅接受本机历史备份");Apply(d.FileName);}}});
  Btn("打开主题和备份目录",28,544,220,delegate{Process.Start(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows),"explorer.exe"),"\""+root+"\"");});
  Add(this,account,"跟随 ChatGPT 强调色",267,546,217,34);account.CheckedChanged+=delegate{PaintSample();};
  Add(this,new Label(),"粉色需在客户端选择，可能随账户同步。",492,551,352,34);
  Btn("桌面叠加 · 壁纸",28,599,220,delegate{using(var paper=new PaperPanel(ColorTranslator.FromHtml(C(2))))paper.ShowDialog(this);});
  Add(this,new Label(),"可选壁纸与区域染色，关闭叠加面板即移除。\r\n模型区可跟随画室强调色，位置可微调。",267,595,580,59);
  Add(this,new Label(),"本地离线   ·   仅处理 Codex 桌面配置   ·   写入前请保存工作并退出客户端",28,662,820,33);
  RefreshList();Scan();
 }
 static void FormTest(bool audit){
  root=Directory.CreateDirectory(Path.Combine(Path.GetTempPath(),"SakuraForm-"+Guid.NewGuid().ToString("N"))).FullName;
  try{
   if(!audit)config=Path.Combine(root,"missing.toml");
   using(var form=new Studio()){
    if(!audit)Check(!form.apply.Enabled,"disable missing configuration");
    if(audit){
     var current=Current();
     Console.WriteLine(form.detect.Text);
     Console.WriteLine("spring identical="+form.Theme().All(p=>current[p.Key].TrimEnd()==p.Value));
     foreach(string backup in Directory.GetFiles(Path.GetDirectoryName(original),"*.json")){
      if(backup!=original&&!Path.GetFileName(backup).StartsWith("history-"))continue;
      var snap=ReadSnap(backup,config);
      Dictionary<string,string> before,after;
      string data=File.ReadAllText(config,utf);
      string restored=Edit(data,snap.fields,out before);
      var clear=keys.ToDictionary(k=>k,k=>"");
      Check(Edit(data,clear,out before)==Edit(restored,clear,out after)&&keys.All(k=>after[k].TrimEnd()==snap.fields[k].TrimEnd()),"restore preflight");
      Console.WriteLine((backup==original?"original":"history")+" restore preflight OK");
     }
    }
    for(int i=0;i<3;i++){
     form.choices.SelectedIndex=i;
     string code=form.Native();
     Check(code.StartsWith("codex-theme-v1:")&&code.Contains(form.C(0))&&code.Contains(form.C(2)),"native");
     if(audit){Console.WriteLine(code);Console.WriteLine(js.Serialize(form.Theme()));}
     form.ReadCode(code);
     Check(form.Native()==code,"read native");
    }
    bool rejected=false;
    try{form.ReadCode("codex-theme-v1:{}");}catch{rejected=true;}
    Check(rejected,"invalid import");
    form.account.Checked=true;
    Check(form.Native().Contains("\"accentSource\":\"chatgpt\"")&&form.Theme()[keys[4]].Contains("\"chatgpt\""),"account");
    Check(PaletteContrast((presets[0]+" light true 48").Split(' '))==48&&PaletteContrast((presets[0]+" light true 48 chatgpt").Split(' '))==48,"palette");
   }
  }finally{Directory.Delete(root);}
 }
 [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
 [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr h,int cmd);
 [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
 static void BringClient(IntPtr h){if(IsIconic(h))ShowWindowAsync(h,9);SetForegroundWindow(h);}
 static ProcessStartInfo ThemeHelper(){
  string folder=AppDomain.CurrentDomain.BaseDirectory;
  string node=null,flags="";
#if PORTABLE
  // Resolve only the runtime next to this launcher. Never modify the user's PATH.
  folder=Path.Combine(folder,"app");
  node=Path.Combine(folder,"runtime","node.exe");
  if(!File.Exists(node)||!File.Exists(Path.Combine(folder,"Launch.cjs")))return null;
  flags=" --portable";
#else
  foreach(string path in (Environment.GetEnvironmentVariable("PATH")??"").Split(';')){
   if(!Regex.IsMatch(path,@"^[A-Za-z]:\\"))continue;
   string candidate=Path.Combine(path,"node.exe");
   if(File.Exists(candidate)){node=candidate;break;}
  }
  if(node==null)return null;
#endif
  var info=new ProcessStartInfo(node,"\""+Path.Combine(folder,"Launch.cjs")+"\""+flags){
   WorkingDirectory=folder,UseShellExecute=false,CreateNoWindow=true
  };
  info.EnvironmentVariables.Remove("NODE_OPTIONS");info.EnvironmentVariables.Remove("NODE_PATH");
  return info;
 }
 public static void Maintenance(){
  var file=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"SakuraCare.exe");
  try{
   if(File.Exists(file)){
    Process.Start(new ProcessStartInfo(file){WorkingDirectory=AppDomain.CurrentDomain.BaseDirectory,UseShellExecute=false});
    return;
   }
  }catch{}
  MessageBox.Show("请从完整压缩包重新解压 SakuraCare.exe，再打开维护中心。","花间画室");
 }
 static void OfferCare(string reason){
  if(MessageBox.Show(reason+"\r\n\r\n要打开维护中心检查版本和主题文件吗？","花间画室 · 启动检查",MessageBoxButtons.YesNo,MessageBoxIcon.Information)==DialogResult.Yes)Maintenance();
 }
 [STAThread]public static int Main(string[] args){
#if PORTABLE
  if(args.Length==0)args=new[]{"--start"};
  if(args.Length==1&&args[0]=="--check-package"){
   // This path deliberately bypasses all live client and tray checks.
   try{
    var info=ThemeHelper();
    if(info==null)return 2;
    info.Arguments+=" --check-package";
    using(var check=Process.Start(info)){
     if(!check.WaitForExit(15000))return 3;
     return check.ExitCode;
    }
   }catch{return 4;}
  }
#endif
  if(args.Contains("--probe-layer")||args.Contains("--test-layer")){try{PaperPanel.Test();PaperLayer.Test(args.Contains("--probe-layer"));return 0;}catch(Exception ex){Console.Error.WriteLine(ex);return 1;}}
  if(args.Contains("--test")||args.Contains("--audit")){
   try{if(args.Contains("--audit"))Console.OutputEncoding=utf;Test();FormTest(args.Contains("--audit"));return 0;}catch(Exception error){Console.Error.WriteLine(error.Message);return 1;}
  }
  try{
   Application.EnableVisualStyles();
   if(args.Length==1&&(args[0]=="--maintenance"||(args[0]=="--start"&&(Control.ModifierKeys&Keys.Shift)!=0))){Maintenance();return 0;}
   if(args.Length==1&&args[0]=="--notice"){OfferCare("画室未能接入桌面窗口。已保留客户端，请先保存工作。");return 0;}
   if(args.Length==1&&args[0]=="--start"){
    bool first;
    using(var gate=new System.Threading.Mutex(false,@"Local\SakuraStudio51Boot",out first)){
    if(!first)return 0;
    System.Threading.Mutex active;
    if(System.Threading.Mutex.TryOpenExisting(@"Local\SakuraStudio4Css",out active)){
     active.Dispose();
     foreach(var p in Process.GetProcessesByName("ChatGPT"))using(p){
      if(p.MainWindowHandle!=IntPtr.Zero){BringClient(p.MainWindowHandle);break;}
     }
     return 0;
    }
    if(Process.GetProcessesByName("ChatGPT").Length==0){
     var info=ThemeHelper();
     if(info!=null){
      using(var helper=Process.Start(info)){
       // Suppress repeat presses until the tray owns its session or launch exits.
       for(int i=0;i<100 && !helper.WaitForExit(100);i++){
        if(System.Threading.Mutex.TryOpenExisting(@"Local\SakuraStudio4Css",out active)){active.Dispose();break;}
       }
       if(helper.HasExited&&helper.ExitCode!=0)MessageBox.Show("主题启动失败，请检查程序文件是否完整。","花间画室 5.3");
      }
      return 0;
     }
#if PORTABLE
     OfferCare("找不到随包程序。请完整解压 ZIP，保留 SakuraStudio.exe 和 app 文件夹的相对位置。");
#else
     OfferCare("没有找到本地 Node.js，无法启动主题。");
#endif
    }
    else OfferCare("客户端正在运行，画室尚未连接。保存工作并完全退出后，再用画室入口启动。");return 0;
   }
   }
   int pid=0;
   if((args.Length==2&&args[0]=="--native-css"&&Int32.TryParse(args[1],out pid)&&pid>0)||
      (args.Length==1&&args[0]=="--quick")){
    using(var mutex=new System.Threading.Mutex(false,pid>0?@"Local\SakuraStudio4Css":@"Local\SakuraStudio4Overlay")){
     bool own;
     try{own=mutex.WaitOne(0);}catch(System.Threading.AbandonedMutexException){own=true;}
     if(!own){MessageBox.Show("画室叠加面板已运行，请从任务栏打开。");return 0;}
     try{Application.Run(pid>0?(Form)new InternalPanel():new PaperPanel(ColorTranslator.FromHtml("#BD3975"),pid,true));}
     finally{mutex.ReleaseMutex();}
    }
   }else Application.Run(new Studio());
   return 0;
  }catch(Exception e){MessageBox.Show(e.Message,"Sakura Studio");return 1;}
 }
}
