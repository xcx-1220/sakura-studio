using System;
using System.IO;
using System.Linq;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Collections.Generic;
using System.Windows.Forms;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

[assembly:System.Reflection.AssemblyTitle("花间画室 · 维护中心")]
[assembly:System.Reflection.AssemblyProduct("Sakura Studio")]
[assembly:System.Reflection.AssemblyVersion("5.3.1.2")]
[assembly:System.Reflection.AssemblyFileVersion("5.3.1.2")]

internal sealed class CarePanel:Panel {
 internal bool Hero;
 internal CarePanel(){DoubleBuffered=true;}
 protected override void OnPaint(PaintEventArgs e){
  base.OnPaint(e);
  var g=e.Graphics;g.SmoothingMode=SmoothingMode.AntiAlias;
  int w=Width-1,h=Height-1,d=30;
  using(var outline=new GraphicsPath()){
   outline.AddArc(0,0,d,d,180,90);outline.AddArc(w-d,0,d,d,270,90);
   outline.AddArc(w-d,h-d,d,d,0,90);outline.AddArc(0,h-d,d,d,90,90);outline.CloseFigure();
   using(var fill=new LinearGradientBrush(ClientRectangle,Hero?Color.FromArgb(255,229,240):Color.White,Hero?Color.FromArgb(242,235,253):Color.White,12f))
    g.FillPath(fill,outline);
   using(var pen=new Pen(Color.FromArgb(239,220,231)))g.DrawPath(pen,outline);
  }
  if(Hero){
   var state=g.Save();
   g.TranslateTransform(51,55);
   using(var petal=new SolidBrush(Color.FromArgb(208,76,135))){
    for(int i=0;i<5;i++){g.FillEllipse(petal,-8,-24,16,21);g.RotateTransform(72);}
    g.FillEllipse(Brushes.White,-6,-6,12,12);
   }
   g.Restore(state);
  }else using(var p=new Pen(Color.FromArgb(245,233,239)))
   for(int n=1;n<5;n++)g.DrawLine(p,24,n*58,Width-24,n*58);
 }
}
internal sealed class CareWindow:Form {
 internal static readonly Color Ink=Color.FromArgb(82,48,67),Muted=Color.FromArgb(121,86,105),Rose=Color.FromArgb(174,45,101),
  Blush=Color.FromArgb(250,229,239),Jade=Color.FromArgb(38,104,81),Amber=Color.FromArgb(144,81,16);
 readonly CareFiles files;
 readonly Label title,subtitle,tip,edition;
 readonly Label[] details=new Label[5],states=new Label[5];
 readonly string[] names={"主题文件","运行环境","桌面客户端","界面兼容性","上次连接"};
 readonly Button scan,fix,undo,update,copy,release;
 readonly List<Button> actions=new List<Button>();
 CareReport report;
 CareUpdate available;
 bool busy,committing;
 Label TextAt(Control parent,string text,int x,int y,int w,int h,float size,Color color,bool bold=false){
  var label=new Label{Text=text,ForeColor=color,BackColor=Color.Transparent,AutoEllipsis=true,TextAlign=ContentAlignment.MiddleLeft,
   Font=new Font(Font.FontFamily,size,bold?FontStyle.Bold:FontStyle.Regular),UseMnemonic=false};
  label.SetBounds(x,y,w,h);parent.Controls.Add(label);return label;
 }
 Button ActionAt(string text,int x,int y,int w,bool primary,Action click){
  var b=new Button{Text=text,BackColor=primary?Rose:Blush,ForeColor=primary?Color.White:Rose,FlatStyle=FlatStyle.Flat,
   Cursor=Cursors.Hand,Font=new Font(Font.FontFamily,9.5f,FontStyle.Bold),UseVisualStyleBackColor=false};
  b.FlatAppearance.BorderSize=0;b.SetBounds(x,y,w,37);
  b.Click+=delegate{if(!busy)click();};Controls.Add(b);actions.Add(b);return b;
 }
 internal CareWindow(CareFiles store){
  files=store;Text="花间画室 · 维护中心";StartPosition=FormStartPosition.CenterScreen;
  Font=new Font("Microsoft YaHei UI",10);BackColor=Color.FromArgb(255,249,252);ForeColor=Ink;
  FormBorderStyle=FormBorderStyle.FixedSingle;MaximizeBox=false;AutoScaleMode=AutoScaleMode.None;DoubleBuffered=true;
  ClientSize=new Size(810,613);AutoScroll=true;
  var hero=new CarePanel{Hero=true};hero.SetBounds(22,20,766,110);Controls.Add(hero);
  title=TextAt(hero,"正在检查花间画室",94,15,487,43,18,Ink,true);
  subtitle=TextAt(hero,"只读检查本机文件和客户端，不会重启窗口。",96,59,642,32,10,Muted);
  edition=TextAt(hero,"花笺 1.2   /   "+CareUpdate.Current,552,21,191,30,9.5f,Rose,true);
  edition.TextAlign=ContentAlignment.MiddleRight;
  var card=new CarePanel();card.SetBounds(22,146,766,291);Controls.Add(card);
  for(int i=0;i<5;i++){
   TextAt(card,names[i],24,58*i+9,117,40,10.5f,Ink,true);
   details[i]=TextAt(card,"检查中…",147,58*i+8,482,42,9.5f,Muted);
   states[i]=TextAt(card,"等待",640,58*i+14,102,30,9.25f,Muted,true);
   states[i].TextAlign=ContentAlignment.MiddleCenter;states[i].BackColor=Blush;
  }
  tip=TextAt(this,"默认离线。只有手动检查更新或打开发布页时才会联网。",26,445,760,47,9.5f,Muted);
  scan=ActionAt("重新检查",22,503,113,true,()=>Scan());
  fix=ActionAt("修复文件",144,503,105,false,()=>Repair(false));
  undo=ActionAt("撤销修复",258,503,105,false,()=>Repair(true));
  copy=ActionAt("复制摘要",372,503,105,false,CopyReport);
  release=ActionAt("发布页",563,503,86,false,OpenRelease);
  update=ActionAt("检查更新",658,503,130,true,()=>UpdateAction());
  TextAt(this,"维护只处理画室本身。设置、收藏、聊天内容和客户端安装包不在修复范围内。",25,552,762,38,9,Muted);
  FormClosing+=delegate(object o,FormClosingEventArgs e){
   if(committing&&e.CloseReason==CloseReason.UserClosing){
    e.Cancel=true;tip.Text="正在保存维护结果，请完成后再关闭。";
   }
  };
  SetBusy(true);Shown+=delegate{Scan();};
 }
 void SetBusy(bool value){
  busy=value;UseWaitCursor=value;
  foreach(var b in actions)b.Enabled=!value;
  if(value)return;
  fix.Enabled=report!=null&&!report.active&&report.changed.Length>0;
  undo.Enabled=report!=null&&!report.active&&report.canUndo;
  fix.BackColor=fix.Enabled?Blush:Color.FromArgb(239,236,238);
  undo.BackColor=undo.Enabled?Blush:Color.FromArgb(239,236,238);
  copy.Enabled=report!=null;
  update.Text=available==null?"检查更新":"下载新版";
 }
 void Row(int i,string text,string label,int level){
  details[i].Text=text;states[i].Text=label;
  states[i].ForeColor=level==0?Jade:level==1?Amber:level==2?Rose:Muted;
  states[i].BackColor=level==0?Color.FromArgb(230,247,239):level==1?Color.FromArgb(255,242,220):level==2?Blush:Color.FromArgb(244,239,245);
 }
 static string Section(string name){
  switch(name){
   case "main":return "主栏";case "sidebar":return "导航";case "question":return "提问";
   case "answer":return "回复";case "compose":return "输入区";case "model":return "模型菜单";default:return "其他";
  }
 }
 static string OutcomeText(Outcome last){
  switch(last.code){
   case "stopped":return "上次画室面板已退出。";
   case "starting":return "上次启动未完成，或仍在等待客户端。";
   case "ok":return last.retries>0?"启动时曾等待窗口，之后连接成功。":"客户端已确认样式加载。";
   case "failed":
    switch(last.reason){
     case "window":return "未能取得窗口列表。保存工作并完全退出后再启动画室。";
     case "no-main":return "未找到受支持的本地主窗口，请检查客户端版本。";
     case "closed":return "与窗口的连接已断开，请从画室入口重新启动。";
     case "styles":return "样式回读失败，可从托盘检查并重载样式。";
     case "files":return "未能生成样式，请先核对主题文件。";
     case "unsupported":return "桌面接口已变化，请检查更新。";
     default:return "未能启动，请检查运行环境和应用执行别名。";
    }
   default:return "还没有可用的启动记录。";
  }
 }
 internal void Render(CareReport r){
  report=r;
  for(int i=1;i<5;i++)Row(i,"等待前一项检查完成。","未检查",3);
  Row(0,"已比对 "+files.Expected.Count+" 个程序和样式文件。","完整",0);
  title.Text="本机检查通过";subtitle.Text="本次检查仅核对安装环境，不代表已登录窗口的实际显示效果。";
  tip.Text="如遇局部样式丢失，可从画室托盘菜单选择「检查并重载样式」。检查更新会连接 GitHub。";
  if(r.issue=="files"){
   title.Text="有 "+r.changed.Length+" 个文件需要修复";subtitle.Text="发现差异，已暂停运行这些文件。修复前会保存当前文件。";
   Row(0,String.Join("、",r.changed),"有差异",2);
   tip.Text=r.active?"请先在画室托盘菜单选择「恢复原生显示并退出」，再重新检查。":"可修复本版本随附的程序与样式。手动改过的文件也会列出，请核对后再修复。";
   return;
  }
  if(r.issue!=""){
   title.Text="运行检查未完成";subtitle.Text="请检查运行程序是否可用，或从发布页重新下载完整便携包。";
   Row(1,r.issue=="runtime"?"找不到可信的 Node.js 运行程序。":"本机诊断程序没有正常返回。","请检查",2);
   return;
  }
  var d=r.details;bool desktop=d.desktop=="ok",alias=d.alias=="ready",markers=d.markers=="full",engine=d.theme=="ok";
  Row(1,"Node.js  "+d.engine+(engine?"    ·    默认、轻量和暂停样式均可生成。":"    ·    请检查默认背景和样式文件。"),engine?"正常":"生成失败",engine?0:2);
  Row(2,desktop?d.version+(alias?"    ·    商店版启动入口正常。":"    ·    请核对 chatgpt-desktop.exe 执行别名。"):
    d.desktop=="absent"?"未找到 OpenAI.Codex 商店包。":"未能识别受支持的 Windows x64 客户端。",!desktop?"未识别":alias?"已识别":"检查别名",!desktop?2:alias?0:1);
  var missing=d.missing??new string[0];
  Row(3,markers?"6 组界面标记就绪    ·    "+(d.slider?"已识别思考滑杆。":"滑杆标记有变化。"):
    missing.Length>0?"未识别 "+String.Join("、",missing.Select(Section))+"。仅尝试基础背景。":"没有可用的界面检查结果。",
    markers?(d.slider?"匹配":"部分匹配"):missing.Length>0?"基础模式":"未确认",markers&&d.slider?0:1);
  var last=d.last;
  bool old=!String.IsNullOrEmpty(last.version)&&last.version!=d.version;
  bool failed=last.code=="failed"&&!old;
  string outcome=OutcomeText(last);
  DateTime when;
  string stamp=DateTime.TryParse(last.at,out when)?when.ToLocalTime().ToString("MM-dd HH:mm")+"   ":"";
  Row(4,stamp+(old?"记录来自旧版客户端 "+last.version+"。":outcome),old?"历史记录":failed?"未完成":last.code=="ok"?"已确认":"参考",old?3:failed?1:last.code=="ok"?0:3);
  if(!desktop||!alias||!markers||!engine||!d.slider){
   title.Text="有项目需要检查";subtitle.Text="客户端更新可能改变界面标记。请根据下方提示处理，再重新检查。";
  }else if(failed){
   title.Text="文件正常，上次连接未完成";
   subtitle.Text="当前版本支持等待窗口并重试。修复文件不会代替重新启动客户端。";
  }else if(r.active)subtitle.Text="检测到画室面板正在运行。上次连接记录仅供参考。";
 }
 async void Scan(string note=null){
  SetBusy(true);title.Text="正在检查花间画室";tip.Text="正在比对文件和检查桌面标记…";
  try{var r=await Task.Run(()=>files.Check());if(IsDisposed)return;Render(r);if(note!=null)tip.Text=note;}
  catch(Exception){if(IsDisposed)return;report=null;title.Text="本机检查未完成";subtitle.Text="请在完整解压的本地目录中重试。";tip.Text="无法访问部分文件，未更改主题。";}
  finally{if(!IsDisposed)SetBusy(false);}
 }
 async void Repair(bool revert){
  if(report==null)return;
  var list=report.changed;
  string text=revert?"还原上一次修复前的文件，可能重新引入原有故障。请仅在旧文件和备份可信时继续。":
   "将先备份再修复以下文件。自定义修改会保存在「维护备份」中。\r\n\r\n"+String.Join("、",list);
  if(MessageBox.Show(this,text+"\r\n\r\n是否继续？","花间画室 · 文件维护",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;
  SetBusy(true);committing=true;string note;
  try{int n=await Task.Run(()=>files.Repair(revert,list));note=(revert?"已撤销修复":"已完成本地修复")+"，涉及 "+n+" 个文件。未关闭客户端。";}
  catch(Exception ex){note=ex is InvalidOperationException||ex is InvalidDataException?ex.Message:"文件可能被占用或已变化。请保留维护备份，退出画室后重新检查。";}
  committing=false;
  if(!IsDisposed)Scan(note);
 }
 void CopyReport(){
  var lines=new List<string>{"花间画室 "+CareUpdate.Current};
  for(int i=0;i<5;i++)lines.Add(names[i]+" · "+states[i].Text+"  "+details[i].Text);
  try{Clipboard.SetText(String.Join("\r\n",lines));tip.Text="已复制检查摘要，不含个人路径、图片、原始日志或聊天记录。";}
  catch{tip.Text="剪贴板暂时不可用，请稍后重试。";}
 }
 void OpenRelease(){
  try{Process.Start(new ProcessStartInfo(CareUpdate.Site+"/releases/latest"){UseShellExecute=true});}catch{tip.Text="无法打开浏览器，请访问 GitHub 上的 xcx-1220/sakura-studio。";}
 }
 async void UpdateAction(){
  SetBusy(true);
  try{
   if(available==null){
    tip.Text="正在向 GitHub 查询公开正式版，只读取发布信息…";
    var latest=await Task.Run(()=>CareUpdate.Check());
    if(IsDisposed)return;
    if(latest.Version>CareUpdate.Current){
     available=latest;tip.Text="发现 "+latest.Version+"。选择「下载新版」将在新文件夹中解压公开版，不覆盖旧程序，保留原有设置。";
    }else tip.Text="当前已是最新正式版 "+CareUpdate.Current+"。";
    return;
   }
   using(var picker=new FolderBrowserDialog{Description="选择保存新版的文件夹。公开版使用春樱渐变，现有版本保持不变。"}){
    if(picker.ShowDialog(this)!=DialogResult.OK)return;
    string folder=picker.SelectedPath;
    IProgress<int> progress=new Progress<int>(n=>{if(!IsDisposed)tip.Text="正在下载公开便携版  "+n+"%   ·   完成后自动校验并解压。";});
    committing=true;
    string dest=await Task.Run(()=>available.DownloadTo(folder,progress.Report));
    if(IsDisposed)return;
    tip.Text="新版已校验并解压。请先退出客户端和画室，再从新目录启动。旧版可随时切回。";
    try{Process.Start(new ProcessStartInfo(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows),"explorer.exe"),"\""+dest+"\""){UseShellExecute=false});}catch{}
    available=null;
   }
  }catch(Exception e){
   if(!IsDisposed)tip.Text=(e is InvalidDataException?"未通过发布信息或文件校验。":"检查未完成，请核对网络和保存位置，或前往发布页。")+"当前版本未变动。";
  }finally{committing=false;if(!IsDisposed)SetBusy(false);}
 }
}
static class CareMain {
 [STAThread]public static int Main(string[] args){
#if PORTABLE
  const bool portable=true;
#else
  const bool portable=false;
#endif
  var files=new CareFiles(AppDomain.CurrentDomain.BaseDirectory,portable);
  if(args.Length>0){
   try{
    if(args[0]=="--verify-files")return files.Differences().Length==0?0:2;
    if(args[0]=="--check"){
     var r=files.Check();Console.WriteLine(new JavaScriptSerializer().Serialize(r));
     if(r.issue!="")return 2;
     return r.details.desktop=="ok"&&r.details.markers=="full"&&r.details.theme=="ok"&&r.details.alias=="ready"&&r.details.slider?0:1;
    }
    return 3;
   }catch{return 4;}
  }
  Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
  Application.Run(new CareWindow(files));return 0;
 }
}
