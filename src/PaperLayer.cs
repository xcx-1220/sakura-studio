using System;
using System.IO;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;
using System.Diagnostics;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using System.ComponentModel;

// Draw the same four stops as Design.cjs, in memory only.
static class SpringWash {
 public static Bitmap Create(int w,int h){
  var area=new Rectangle(0,0,w,h);
  var canvas=new Bitmap(w,h);
  using(var g=Graphics.FromImage(canvas))
  using(var brush=new LinearGradientBrush(area,Color.White,Color.White,30f,false)){
   var stops=new ColorBlend(4);
   stops.Colors=new[]{Color.FromArgb(236,139,169),Color.FromArgb(255,229,188),Color.FromArgb(255,248,243),Color.FromArgb(183,160,223)};
   stops.Positions=new[]{0f,.38f,.59f,1f};
   brush.InterpolationColors=stops;
   g.FillRectangle(brush,area);
  }
  return canvas;
 }
}

// An independent, non-activating window. Never reads client pixels, messages or input.
sealed partial class PaperLayer : Form {
 [StructLayout(LayoutKind.Sequential)] struct RECT { public int left,top,right,bottom; }
 [StructLayout(LayoutKind.Sequential,Pack=1)] struct Blend { public byte op,flags,alpha,format; }
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h,out RECT rect);
 [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h,ref Point p);
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out int id);
 [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
 [DllImport("user32.dll")] static extern uint GetDpiForWindow(IntPtr h);
 [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h,int cmd);
 [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h,int command);
 [DllImport("user32.dll",SetLastError=true)] static extern bool SetWindowPos(IntPtr h,IntPtr after,int x,int y,int w,int height,int flags);
 [DllImport("user32.dll",SetLastError=true)] static extern bool UpdateLayeredWindow(IntPtr h,IntPtr dest,ref Point pos,ref Size size,IntPtr src,ref Point origin,uint key,ref Blend blend,uint flags);
 [DllImport("gdi32.dll")] static extern IntPtr CreateCompatibleDC(IntPtr h);
 [DllImport("gdi32.dll")] static extern IntPtr SelectObject(IntPtr dc,IntPtr obj);
 [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr obj);
 [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr dc);
 const int LayerStyles=0x80000|0x20|0x08000000|0x80; // layered, mouse transparent, no activate, tool window
 protected override CreateParams CreateParams {
  get{var p=base.CreateParams;p.ExStyle|=LayerStyles;return p;}
 }
 public PaperLayer(){
  FormBorderStyle=FormBorderStyle.None;ShowInTaskbar=false;StartPosition=FormStartPosition.Manual;
 }
 public int BoundPid;
 public Image Paper;
 Rose tint;
 public bool ColorPicker;
 public int ShiftX,ShiftY;
 public Color Accent=ColorTranslator.FromHtml("#BD3975");
 public bool ColorFailed;
 public bool ColorActive {get{return tint!=null&&tint.ShownNow;}}
 void HideTint(){if(tint!=null)tint.Clear();}
 void UpdateTint(IntPtr client,Rectangle rect,float scale){
  if(!ColorPicker||ColorFailed||GetForegroundWindow()!=client){HideTint();return;}
  var zone=Rose.Zone(rect,scale,Rail,ShiftX,ShiftY);
  if(zone.Width<120||zone.Height<50||!Screen.FromRectangle(zone).Bounds.Contains(zone)){
   HideTint();return;
  }
  try{
   if(tint==null)tint=new Rose();
   tint.Display(zone,Handle,Accent);
   if(GetForegroundWindow()!=client||!Above(client)||GetWindow(tint.Handle,GW_HWNDPREV)!=Handle||
      !Uncloaked(tint.Handle)||(GetWindowLong(tint.Handle,-20)&8)!=0)HideTint();
  }catch{
   if(tint!=null){tint.Dispose();tint=null;}ColorFailed=true;
  }
 }
 protected override void Dispose(bool disposing){
  if(disposing&&tint!=null){tint.Dispose();tint=null;}
  base.Dispose(disposing);
 }
 public int Strength=22, Rail=216, Footer=0, TopGap=72;
 public Color RailColor=ColorTranslator.FromHtml("#FFE3EF"),InputColor=ColorTranslator.FromHtml("#FADBEA");
 public bool Dirty=true;
 Rectangle last; uint dpi; IntPtr target; int targetPid;
 public void Clear(){
  HideTint();
  if(IsHandleCreated&&IsWindowVisible(Handle))ShowWindow(Handle,0);
  last=Rectangle.Empty;target=IntPtr.Zero;
 }
 static bool Supported(Process p,IntPtr window){
  if(window==IntPtr.Zero||!String.Equals(p.ProcessName,"ChatGPT",StringComparison.OrdinalIgnoreCase)||p.MainWindowHandle!=window)return false;
  string path=p.MainModule.FileName;
  return path.IndexOf(@"\WindowsApps\OpenAI.Codex_",StringComparison.OrdinalIgnoreCase)>=0
   &&path.EndsWith(@"__2p2nqsd0c76g0\app\ChatGPT.exe",StringComparison.OrdinalIgnoreCase);
 }
 static Rectangle BoundsOf(IntPtr h){
  RECT r; Point p=Point.Empty;
  if(!IsWindowVisible(h)||IsIconic(h)||!GetClientRect(h,out r)||!ClientToScreen(h,ref p))return Rectangle.Empty;
  if(r.right<460||r.bottom<350||(long)r.right*r.bottom>18000000)return Rectangle.Empty;
  return new Rectangle(p,new Size(r.right,r.bottom));
 }
 const int GW_HWNDPREV=3; // toward the front of the desktop
 // Hidden utility windows can sit between the two windows in z order.
 bool Above(IntPtr client){
  IntPtr current=client;
  for(int i=0;i<1024;i++){
   current=GetWindow(current,GW_HWNDPREV);
   if(current==Handle)return true;
   if(tint!=null&&tint.IsHandleCreated&&current==tint.Handle)continue;
   if(current==IntPtr.Zero)return false;
   if(IsWindowVisible(current)&&!IsIconic(current)&&Uncloaked(current))return false;
  }
  return false;
 }
 [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h,int attribute,out int value,int size);
 static bool Uncloaked(IntPtr h){
  int cloak;
  return DwmGetWindowAttribute(h,14,out cloak,4)==0&&cloak==0;
 }
 // Stay directly above the last verified main window, below other apps.
 public bool Follow(){
  IntPtr old=SetThreadDpiAwarenessContext(new IntPtr(-4));
  try{
   IntPtr h=target==IntPtr.Zero?GetForegroundWindow():target;
   int pid;
   if(h==IntPtr.Zero||GetWindowThreadProcessId(h,out pid)==0){Clear();return false;}
   if(BoundPid!=0&&pid!=BoundPid){Clear();return false;}
   if(target==IntPtr.Zero){
    try{using(var p=Process.GetProcessById(pid))if(!Supported(p,h))return false;}
    catch(ArgumentException){return false;}catch(InvalidOperationException){return false;}catch(Win32Exception){return false;}
   }else if(pid!=targetPid){Clear();return false;}
   var rect=BoundsOf(h);
   if(rect.IsEmpty||!Uncloaked(h)||(GetWindowLong(h,-20)&8)!=0){Clear();return false;}
   uint scale=GetDpiForWindow(h);
   bool redraw=rect.Size!=last.Size||Dirty||dpi!=scale;
   if(redraw){
    using(var bitmap=Render(rect.Size,scale/96f))Upload(bitmap,rect.Location,255);
    Dirty=false;dpi=scale;
   }
   if(BoundsOf(h)!=rect){Clear();return false;}
   IntPtr prior=GetWindow(h,GW_HWNDPREV);
   bool adjacent=Above(h);
   if(!adjacent&&GetForegroundWindow()!=h){Clear();return false;}
   if(!adjacent||last!=rect||!IsWindowVisible(Handle)){
    if(adjacent||prior==IntPtr.Zero||(GetWindowLong(prior,-20)&8)!=0)prior=IntPtr.Zero;
    if(!SetWindowPos(Handle,prior,rect.X,rect.Y,rect.Width,rect.Height,0x10|0x40|0x200|(adjacent?4:0))){Clear();return false;}
   }
   if(!IsWindowVisible(Handle)||!Uncloaked(Handle)||BoundsOf(Handle)!=rect||
      (GetWindowLong(Handle,-20)&8)!=0||!Above(h)){
    Clear();return false;
   }
   target=h;targetPid=pid;last=rect;
   UpdateTint(h,rect,scale/96f);
   return true;
  }finally{if(old!=IntPtr.Zero)SetThreadDpiAwarenessContext(old);}
 }
 Bitmap Render(Size size,float scale){
  int w=size.Width,h=size.Height,x=Math.Min((int)(Rail*scale),w/2),y=Math.Min((int)(TopGap*scale),h/3);
  int foot=Math.Min((int)(Footer*scale),h/3);
  var result=new Bitmap(w,h,PixelFormat.Format32bppPArgb);
  try{
   using(Graphics g=Graphics.FromImage(result)){
    g.Clear(Color.Transparent);
    int alpha=Strength*255/100;
    if(x>0)using(var b=new LinearGradientBrush(new Rectangle(0,y,x,h-y),Color.FromArgb(alpha,RailColor),Color.FromArgb(alpha,244,237,249),90f))
     g.FillRectangle(b,0,y,x,h-y);
    var area=new Rectangle(x,y,w-x,h-y);
    if(Paper!=null){
     float ratio=Math.Max(area.Width/(float)Paper.Width,area.Height/(float)Paper.Height);
     float sw=area.Width/ratio,sh=area.Height/ratio;
     using(var attr=new ImageAttributes()){
      attr.SetColorMatrix(new ColorMatrix{Matrix33=Strength/100f});
      g.InterpolationMode=InterpolationMode.HighQualityBilinear;
      g.DrawImage(Paper,area,(Paper.Width-sw)/2,(Paper.Height-sh)/2,sw,sh,GraphicsUnit.Pixel,attr);
     }
    }
    if(foot>0){
     int width=Math.Min((int)(790*scale),area.Width-24),left=x+(area.Width-width)/2;
     int top=h-foot-12,d=Math.Min(36,foot);
     using(var path=new GraphicsPath())
     using(var brush=new SolidBrush(Color.FromArgb(alpha,InputColor))){
      path.AddArc(left,top,d,d,180,90);path.AddArc(left+width-d,top,d,d,270,90);
      path.AddArc(left+width-d,top+foot-d,d,d,0,90);path.AddArc(left,top+foot-d,d,d,90,90);path.CloseFigure();
      g.CompositingMode=CompositingMode.SourceCopy;g.SmoothingMode=SmoothingMode.AntiAlias;
      g.FillPath(brush,path);
     }
    }
   }
   return result;
  }catch{result.Dispose();throw;}
 }
 void Upload(Bitmap map,Point position,byte opacity){
  IntPtr dc=CreateCompatibleDC(IntPtr.Zero),bmp=IntPtr.Zero,prior=IntPtr.Zero;
  if(dc==IntPtr.Zero)throw new Win32Exception();
  try{
   bmp=map.GetHbitmap(Color.FromArgb(0));prior=SelectObject(dc,bmp);
   Point origin=Point.Empty;Size size=map.Size;
   var blend=new Blend{alpha=opacity,format=1};
   if(!UpdateLayeredWindow(Handle,IntPtr.Zero,ref position,ref size,dc,ref origin,0,ref blend,2))throw new Win32Exception();
  }finally{
   if(prior!=IntPtr.Zero)SelectObject(dc,prior);
   if(bmp!=IntPtr.Zero)DeleteObject(bmp);
   DeleteDC(dc);
  }
 }
 [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h,int index);
 public static void Test(bool probe){
  using(var layer=new PaperLayer()){
   layer.Footer=100;
   using(var source=new Bitmap(40,40)){
    using(var g=Graphics.FromImage(source))g.Clear(Color.White);
    layer.Paper=source;
    using(var map=layer.Render(new Size(860,500),1)){
     if(map.GetPixel(430,8).A!=0||map.GetPixel(430,250).A<53||map.GetPixel(430,450).A>58)throw new Exception("layer alpha");
     layer.Upload(map,new Point(-3000,-3000),0);
    }
    if(probe){
     foreach(var p in Process.GetProcessesByName("ChatGPT"))using(p){
      IntPtr h=p.MainWindowHandle;
      if(!Supported(p,h))continue;
      var r=BoundsOf(h);
      Console.WriteLine("Host recognized. Visible bounds: "+r.Size+" foreground="+(h==GetForegroundWindow()));
      if(!r.IsEmpty){
       using(var map=layer.Render(r.Size,GetDpiForWindow(h)/96f))layer.Upload(map,r.Location,0);
       Console.WriteLine("Hidden Windows layer uploaded at client bounds");
      }
      return;
     }
     throw new Exception("No supported window");
    }
   }
  }
 }
}


sealed class PaperPanel : Form {
 readonly PaperLayer layer=new PaperLayer();
 readonly Timer timer=new Timer{Interval=65};
 readonly Label state=new Label();
 readonly CheckBox enable=new CheckBox();
 public PaperPanel():this(ColorTranslator.FromHtml("#BD3975")){}
 readonly Stopwatch lifetime=Stopwatch.StartNew();
 readonly bool nativeCss;
 bool cssFailed,closeRequested;
 readonly Label cssState=new Label();
 public PaperPanel(Color accent,int pid=0,bool quick=false){
  nativeCss=pid>0;
  if(quick&&!nativeCss){
   foreach(var host in Process.GetProcessesByName("ChatGPT"))using(host){
    try{if(host.MainWindowHandle!=IntPtr.Zero&&host.MainModule.FileName.IndexOf(@"\WindowsApps\OpenAI.Codex_",StringComparison.OrdinalIgnoreCase)>=0){pid=host.Id;break;}}catch{}
   }
  }
  layer.BoundPid=pid;
  layer.Accent=accent;
  Font=new Font("Microsoft YaHei UI",10);BackColor=Color.FromArgb(255,248,250);ForeColor=Color.FromArgb(83,48,68);
  Text=nativeCss?"花间画室 5.3 · 控件样式":"花间画室 5.3 · 兼容模式";ClientSize=new Size(510,604);StartPosition=FormStartPosition.CenterParent;
  FormBorderStyle=FormBorderStyle.FixedDialog;MaximizeBox=false;
  Put(new Label(),"春日信笺   ·   桌面叠加",22,18,460,40).Font=new Font(Font.FontFamily,15,FontStyle.Bold);
  Put(new Label(),"先切到 ChatGPT，壁纸会跟随主窗口。单窗口截图可能不含壁纸。关闭此面板即可移除。",24,64,460,58);
  ButtonOf("春樱渐变",24,126,130,()=>SetPaper(SpringWash.Create(1280,720)));
  ButtonOf("选择本地壁纸",166,126,152,Choose);
  ButtonOf("仅区域染色",330,126,150,()=>SetPaper(null));
  Number("叠加强度 %",174,layer.Strength,1,28,v=>layer.Strength=v);
  Number("顶部留白",216,layer.TopGap,0,220,v=>layer.TopGap=v);
  Number("侧栏宽度",258,layer.Rail,0,600,v=>layer.Rail=v);
  Number("底部高度",300,layer.Footer,0,260,v=>layer.Footer=v);
  Put(new Label(),"数值越小，文字越清楚",272,179,220,32);
  Put(new Label(),"区域尺寸按逻辑像素估算",272,221,223,32);
  var rail=ButtonOf("侧栏渐变起色",275,255,205,()=>{});
  var foot=ButtonOf("底部圆角色块",275,297,205,()=>{});
  BindColor(rail,true);BindColor(foot,false);
  Put(new Label(),"宽度或高度设为 0 关闭区域。控件与气泡没有独立样式。",24,345,472,32);
  if(!nativeCss){
  var colorMode=Put(new CheckBox(),"模型区跟随强调色",24,374,240,34);
  colorMode.CheckedChanged+=delegate{layer.ColorPicker=colorMode.Checked;layer.ColorFailed=false;};
  colorMode.Checked=true;
  var swatch=Put(new Label(),"#"+(accent.ToArgb()&0xffffff).ToString("X6"),275,374,205,32);
  swatch.TextAlign=ContentAlignment.MiddleCenter;swatch.BackColor=accent;
  swatch.ForeColor=accent.GetBrightness()<.60?Color.White:Color.Black;
  Number("向右偏移",414,0,-450,450,v=>layer.ShiftX=v);
  Number("向上偏移",450,0,-100,450,v=>layer.ShiftY=v);
  Put(new Label(),"区域调色会影响邻近颜色。彻底退出客户端后从 4.1 启动可用控件样式。",272,414,219,85);
  }else{
   Put(cssState,"滑杆 · 玫瑰粉     思考档位 · 深莓红     模型名 · 灰紫",24,380,466,48).ForeColor=accent;
   Put(new Label(),"样式已由客户端回读确认，无需区域调色。取消壁纸不影响控件。关闭面板将请求撤销样式。",24,440,466,68);
  }
  Put(enable,nativeCss?"显示主题背景":"启用桌面叠加",24,514,208,38);
  ButtonOf("切回原生显示",274,514,206,()=>{enable.Checked=false;Close();});
  Put(state,"",24,561,464,34);
  enable.CheckedChanged+=delegate{
   timer.Enabled=enable.Checked||pid>0;
   if(enable.Checked)RefreshLayer();
   else{layer.Clear();state.Text=nativeCss?"已关闭壁纸，控件样式保留。":"已关闭叠加，原生配色保留。";}
  };
  timer.Tick+=delegate{
   timer.Stop();
   if(pid>0&&lifetime.ElapsedMilliseconds>=900){
    lifetime.Restart();
    try{using(var c=Process.GetProcessById(pid))if(!String.Equals(c.ProcessName,"ChatGPT",StringComparison.OrdinalIgnoreCase))closeRequested=true;}
    catch(ArgumentException){closeRequested=true;}catch(InvalidOperationException){closeRequested=true;}
    if(closeRequested){Close();return;}
   }
   if(enable.Checked)RefreshLayer();
   if(!timerDisposed&&(enable.Checked||pid>0)){
    timer.Interval=nativeCss?100:layer.ColorActive?22:85;
    timer.Start();
   }
  };
  if(quick){
   WindowState=FormWindowState.Minimized;
   Shown+=delegate{
    enable.Checked=true;
    if(nativeCss)System.Threading.Tasks.Task.Factory.StartNew(ReadStatus);
   };
  }
  SetPaper(SpringWash.Create(1280,720));
 }
 void ReadStatus(){
  try{
   string line;
   while((line=Console.ReadLine())!=null){
    string msg=line;
    BeginInvoke((Action)delegate{
     if(msg=="exit"){closeRequested=true;return;}
     cssFailed=msg=="failed";
     cssState.Text=cssFailed?"样式重新加载失败。退出客户端后重新启动画室。":"控件样式已回读 · 玫瑰粉 / 深莓红 / 灰紫";
    });
   }
  }catch(Exception){ /* desktop exit is checked separately */ }
 }
 void BindColor(Button b,bool rail){
  b.BackColor=rail?layer.RailColor:layer.InputColor;
  b.Click+=delegate{
   using(var d=new ColorDialog{FullOpen=true,Color=b.BackColor}){
    if(d.ShowDialog(this)!=DialogResult.OK)return;
    b.BackColor=d.Color;b.ForeColor=d.Color.GetBrightness()<.5?Color.White:Color.Black;
    if(rail)layer.RailColor=d.Color;else layer.InputColor=d.Color;
    layer.Dirty=true;
   }
  };
 }
 void RefreshLayer(){
  try{
   bool on=layer.Follow();
   if(nativeCss){state.Text=on?"壁纸运行中，控件由客户端直接绘制。":"正在等待绑定的客户端窗口。";return;}
   state.Text=layer.ColorFailed?"局部调色不可用，壁纸独立运行。":layer.ColorActive?"壁纸和模型区调色已运行。":on?"壁纸运行中，模型区调色仅在客户端前台启用。":"已启用，请切换到本机 ChatGPT 主窗口。";
  }
  catch{enable.Checked=false;state.Text="无法建立叠加窗口，已关闭。原生配色保留。";}
 }
 void Choose(){
  using(var d=new OpenFileDialog{Filter="本地图片|*.png;*.jpg;*.jpeg",RestoreDirectory=true}){
   if(d.ShowDialog(this)==DialogResult.OK)LoadPaper(d.FileName);
  }
 }
 void LoadPaper(string file){
  var info=new FileInfo(file);
  if(!System.Text.RegularExpressions.Regex.IsMatch(info.FullName,@"^[a-zA-Z]:\\")||
   new DriveInfo(info.Directory.Root.FullName).DriveType!=DriveType.Fixed||
   !info.Exists||info.Length>24*1024*1024||(info.Attributes&FileAttributes.ReparsePoint)!=0)
   throw new Exception("请选择本地磁盘上不超过 24 MB 的普通图片。");
  using(var stream=File.OpenRead(file))
  using(var img=Image.FromStream(stream,false,false)){
   if((img.RawFormat.Guid!=ImageFormat.Png.Guid&&img.RawFormat.Guid!=ImageFormat.Jpeg.Guid)||(long)img.Width*img.Height>24000000)
    throw new Exception("需要不超过 2400 万像素的 PNG 或 JPEG。");
   SetPaper(new Bitmap(img));
  }
 }
 void SetPaper(Image img){
  var previous=layer.Paper;layer.Paper=img;
  if(previous!=null)previous.Dispose();layer.Dirty=true;
  state.Text=img==null?"已关闭图片，保留区域染色。":"壁纸已加载到内存，勾选启用后切换到客户端。";
 }
 T Put<T>(T c,string text,int x,int y,int w,int h)where T:Control{
  c.Text=text;c.SetBounds(x,y,w,h);Controls.Add(c);return c;
 }
 Button ButtonOf(string text,int x,int y,int w,Action action){
  var b=Put(new Button(),text,x,y,w,36);b.BackColor=Color.FromArgb(249,222,235);b.FlatStyle=FlatStyle.Flat;b.FlatAppearance.BorderSize=0;
  b.Click+=delegate{try{action();}catch{MessageBox.Show(this,"请使用本地普通 PNG 或 JPEG 图片，最大 24 MB、2400 万像素。");}};return b;
 }
 void Number(string title,int y,int initial,int min,int max,Action<int> set){
  Put(new Label(),title,24,y+4,130,32);
  var n=Put(new NumericUpDown{Minimum=min,Maximum=max},"",162,y,86,32);
  n.Value=initial;n.ValueChanged+=delegate{set((int)n.Value);layer.Dirty=true;};
 }
 protected override void Dispose(bool disposing){
  if(disposing&&!timerDisposed){
   timerDisposed=true;timer.Stop();timer.Dispose();layer.Clear();
   if(layer.Paper!=null)layer.Paper.Dispose();
   layer.Dispose();
  }
  base.Dispose(disposing);
 }
 bool timerDisposed;
 public static void Test(){
  using(var panel=new PaperPanel()){
   if(panel.enable.Checked||panel.timer.Enabled||panel.layer.Paper==null)throw new Exception("wallpaper initialization");
   panel.SetPaper(null);
  }
 }
}
