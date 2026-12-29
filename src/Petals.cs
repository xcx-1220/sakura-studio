using System;
using System.IO;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;
using System.Security.Cryptography;
using System.Web.Script.Serialization;
using System.Collections.Generic;
using System.Text.RegularExpressions;

sealed class PetalSettings {
 public int effects=1,contentAlpha=65,contentBlur=3;
 public bool contentTheme=true;
 public int strength=22,rail=12,dim=12,pos=50,vertical=50,zoom=100,theme=0,nightX=50,nightY=50,nightZoom=100;
 public int blur=6,userAlpha=75,replyAlpha=45;
 public bool glass=true,night=false,pause=false,lite=false;
 public string light="",dark="",accent="#BD3975",railColor="";
}
sealed class Album {
 public List<string> order=new List<string>(),hidden=new List<string>();
 public Dictionary<string,string> names=new Dictionary<string,string>();
 public Dictionary<string,int[]> views=new Dictionary<string,int[]>();
}
sealed class Pill:Button {
 public Color Fill=Color.FromArgb(252,235,242),Ink=Color.FromArgb(142,57,92);
 public Pill(){FlatStyle=FlatStyle.Flat;FlatAppearance.BorderSize=0;Cursor=Cursors.Hand;DoubleBuffered=true;}
 protected override void OnPaint(PaintEventArgs e){
  var g=e.Graphics;g.SmoothingMode=SmoothingMode.AntiAlias;g.Clear(Parent.BackColor);
  int d=Math.Min(20,Height-2);
  using(var p=new GraphicsPath()){
   p.AddArc(0,0,d,d,180,90);p.AddArc(Width-d-1,0,d,d,270,90);
   p.AddArc(Width-d-1,Height-d-1,d,d,0,90);p.AddArc(0,Height-d-1,d,d,90,90);p.CloseFigure();
   using(var b=new SolidBrush(ClientRectangle.Contains(PointToClient(MousePosition))?ControlPaint.Dark(Fill,.06f):Fill))g.FillPath(b,p);
  }
  TextRenderer.DrawText(g,Text,Font,ClientRectangle,Enabled?Ink:Color.Gray,TextFormatFlags.HorizontalCenter|TextFormatFlags.VerticalCenter|TextFormatFlags.EndEllipsis);
  if(Focused&&ShowFocusCues)ControlPaint.DrawFocusRectangle(g,Rectangle.Inflate(ClientRectangle,-5,-5));
 }
}
sealed class Surface:Panel {public Surface(){DoubleBuffered=true;ResizeRedraw=true;}}
sealed class RoseScale:Control {
 public int lo,hi,val;
 public Action<int> change;
 public RoseScale(){DoubleBuffered=true;Cursor=Cursors.Hand;TabStop=true;AccessibleRole=AccessibleRole.Slider;}
 public void Set(int v){val=Math.Min(hi,Math.Max(lo,v));AccessibleDescription=val.ToString();Invalidate();}
 void Slide(int x){Set(lo+(int)Math.Round((hi-lo)*(x-9.0)/Math.Max(1,Width-18)));change(val);}
 protected override void OnMouseDown(MouseEventArgs e){if(e.Button==MouseButtons.Left){Focus();Capture=true;Slide(e.X);}}
 protected override void OnMouseMove(MouseEventArgs e){if(Capture&&e.Button==MouseButtons.Left)Slide(e.X);}
 protected override bool IsInputKey(Keys k){return k==Keys.Left||k==Keys.Right||base.IsInputKey(k);}
 protected override void OnKeyDown(KeyEventArgs e){if(e.KeyCode==Keys.Left||e.KeyCode==Keys.Right){Set(val+(e.KeyCode==Keys.Left?-1:1));change(val);}}
 protected override void OnGotFocus(EventArgs e){base.OnGotFocus(e);Invalidate();}
 protected override void OnLostFocus(EventArgs e){base.OnLostFocus(e);Invalidate();}
 protected override void OnPaint(PaintEventArgs e){
  var g=e.Graphics;g.SmoothingMode=SmoothingMode.AntiAlias;int y=Height/2,x=9+(Width-18)*(val-lo)/(hi-lo);
  using(var p=new Pen(Color.FromArgb(241,224,233),5)){p.StartCap=p.EndCap=LineCap.Round;g.DrawLine(p,9,y,Width-9,y);p.Color=Color.FromArgb(210,90,141);g.DrawLine(p,9,y,x,y);g.FillEllipse(Brushes.White,x-6,y-6,12,12);p.Width=Focused?3:2;g.DrawEllipse(p,x-6,y-6,12,12);}
 }
}
sealed class InternalPanel:Form {
 readonly NotifyIcon tray=new NotifyIcon();
 readonly Timer debounce=new Timer{Interval=140};
 readonly string home=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"SakuraStudio5");
 readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=1048576};
 readonly Label status=new Label(),version=new Label(),title=new Label(),hint=new Label();
 readonly ComboBox theme=new ComboBox();
 readonly CheckBox pause=new CheckBox(),night=new CheckBox(),lite=new CheckBox();
 readonly List<string> ids=new List<string>();
 readonly Surface canvas=new Surface(),library=new Surface(),looks=new Surface();
 readonly ListBox list=new ListBox();
 readonly Dictionary<string,Bitmap> thumbs=new Dictionary<string,Bitmap>();
 readonly Dictionary<string,RoseScale> bars=new Dictionary<string,RoseScale>();
 readonly TextBox rename=new TextBox();
 readonly string[] levels={"关闭","轻柔","标准","华丽"};
 readonly Pill[] choices=new Pill[4];
 readonly Label effectHint=new Label();
 void Effects(int value){
  prefs.effects=Math.Max(0,Math.Min(3,value));
  for(int i=0;i<4;i++){Mark(choices[i],i==prefs.effects);choices[i].Enabled=!prefs.lite;}
  effectHint.Text=prefs.lite?"轻量模式已暂停特效，取消勾选可恢复。":new[]{"关闭滑杆特效，保留主题配色。","柔光花瓣与细流光，拖动时暂停。","清晰的花瓣、流光与组合星轨。","更明亮的星光，保持相同动画节奏。"}[prefs.effects];
  Changed();
 }
 readonly Surface contentPage=new Surface();
 readonly CheckBox follow=new CheckBox();
 readonly Pill contentTab=new Pill();
 readonly Pill tab=new Pill(),styleTab=new Pill(),dayButton=new Pill(),nightButton=new Pill(),railSwatch=new Pill(),accentSwatch=new Pill();
 static readonly Color Berry=Color.FromArgb(177,50,106),Muted=Color.FromArgb(136,102,119),Blush=Color.FromArgb(252,235,242);
 PetalSettings prefs=new PetalSettings(); Album album=new Album();
 bool ready,loading=true,nocturnal,drag;
 Point start;int startX,startY;
 Bitmap preview;
 string file{get{return Path.Combine(home,"settings53.json");}}
 string index{get{return Path.Combine(home,"album53.json");}}
 string papers{get{return Path.Combine(home,"papers");}}
 string Selected{get{return nocturnal?prefs.dark:prefs.light;}}
 string NameOf(string id){return id==""?"春樱渐变":album.names.ContainsKey(id)?album.names[id]:"收藏 "+id.Substring(0,8);}
 string Source(string id){return Path.Combine(papers,id+".img");}
 T Put<T>(Control c,T child,string text,int x,int y,int w,int h) where T:Control{
  child.Text=text;child.SetBounds(x,y,w,h);c.Controls.Add(child);
  var label=child as Label;if(label!=null){label.TextAlign=ContentAlignment.MiddleLeft;label.AutoEllipsis=true;}
  return child;
 }
 Label Tell(Control c,string t,int x,int y,int w,int h,float sz,bool bold=false){
  var l=Put(c,new Label(),t,x,y,w,h);l.Font=new Font(Font.FontFamily,sz,bold?FontStyle.Bold:FontStyle.Regular);if(!bold)l.ForeColor=Muted;return l;
 }
 Pill ButtonOn(Control c,string t,int x,int y,int w,Action a){
  var b=Put(c,new Pill(),t,x,y,w,32);b.Click+=delegate{a();};return b;
 }
 void Mark(Pill b,bool active){b.Fill=active?Berry:Blush;b.Ink=active?Color.White:Berry;b.Invalidate();}
 void Range(Control c,string id,string label,int x,int y,int w,int min,int max,Action<int> setter){
  Tell(c,label,x,y,100,30,9.5f,true);
  var s=Put(c,new RoseScale(),"",x+101,y,w-159,30);s.lo=min;s.hi=max;s.AccessibleName=label;
  var v=Tell(c,"",x+w-54,y,54,30,9.5f);v.TextAlign=ContentAlignment.MiddleRight;v.ForeColor=Berry;
  s.change=delegate(int value){v.Text=value+((id=="blur"||id=="contentBlur")?" px":"%");if(!loading){setter(value);Changed();}};
  bars[id]=s;
 }
 void Set(string id,int value){var s=bars[id];s.Set(value);s.change(s.val);}
 void Changed(){if(loading)return;canvas.Invalidate();debounce.Stop();debounce.Start();}
 static void Write(string dest,string value){
  string tmp=dest+".new";File.WriteAllText(tmp,value,new System.Text.UTF8Encoding(false));
  if(File.Exists(dest))File.Replace(tmp,dest,null);else File.Move(tmp,dest);
 }
 void Apply(){
  debounce.Stop();
  try{
   SaveView();string line=json.Serialize(prefs);
   Write(index,json.Serialize(album));Write(file,line);
   Console.WriteLine(line);Console.Out.Flush();
  }catch(Exception){status.Text="未能保存设置，请检查本地目录。";}
 }
 void SaveView(){
  album.views["d"+prefs.light]=new[]{prefs.pos,prefs.vertical,prefs.zoom,prefs.strength,prefs.rail};
  album.views["n"+prefs.dark]=new[]{prefs.nightX,prefs.nightY,prefs.nightZoom,prefs.dim,0};
 }
 void Choose(string id){
  SaveView();int[] v;
  if(!album.views.TryGetValue((nocturnal?"n":"d")+id,out v)||v==null||v.Length!=5)v=new[]{50,50,100,nocturnal?12:22,12};
  if(nocturnal){prefs.dark=id;prefs.nightX=v[0];prefs.nightY=v[1];prefs.nightZoom=v[2];prefs.dim=v[3];}
  else{prefs.light=id;prefs.pos=v[0];prefs.vertical=v[1];prefs.zoom=v[2];prefs.strength=v[3];prefs.rail=v[4];}
  Sync();Changed();
 }
 void MoveBy(int n){
  int i=ids.IndexOf(Selected),j=i+n;if(i<=0||j<=0||j>=ids.Count)return;
  ids.RemoveAt(i);ids.Insert(j,Selected);Rebuild();Changed();
 }
 void Rebuild(){
  loading=true;album.order=new List<string>(ids);list.BeginUpdate();list.Items.Clear();
  foreach(var id in ids)list.Items.Add(NameOf(id));
  list.SelectedIndex=ids.IndexOf(Selected);list.EndUpdate();loading=false;
 }
 void Remove(){
  string id=Selected;if(id=="")return;
  SaveView();bool old=nocturnal;
  if(prefs.light==id){nocturnal=false;Choose("");}
  if(prefs.dark==id){nocturnal=true;Choose("");}
  nocturnal=old;album.hidden.Add(id);ids.Remove(id);Rebuild();Sync();Changed();
  status.Text="已从收藏移除，原图未改动。可撤销移除。";
 }
 void Undo(){
  if(album.hidden.Count==0)return;int i=album.hidden.Count-1;string id=album.hidden[i];album.hidden.RemoveAt(i);
  if(Valid(id)&&!ids.Contains(id)){ids.Add(id);Rebuild();Choose(id);}else Changed();
 }
 bool Valid(string id){return id!=null&&Regex.IsMatch(id,"^[a-f0-9]{64}$")&&File.Exists(Source(id));}
 Bitmap Read(string id,int w,int h){
  try{
   if(id=="")return SpringWash.Create(w,h);
   var f=new FileInfo(Source(id));if(!f.Exists||f.Length>6291456||(f.Attributes&FileAttributes.ReparsePoint)!=0)return null;
   using(var im=Image.FromFile(f.FullName)){
    if((long)im.Width*im.Height>20000000)return null;
    double scale=Math.Min(1,Math.Min((double)w/im.Width,(double)h/im.Height));
    return new Bitmap(im,Math.Max(1,(int)(im.Width*scale)),Math.Max(1,(int)(im.Height*scale)));
   }
  }catch{return null;}
 }
 void Row(object sender,DrawItemEventArgs e){
  if(e.Index<0||e.Index>=ids.Count)return;
  string id=ids[e.Index];bool active=e.Index==list.SelectedIndex;
  using(var brush=new SolidBrush(active?Blush:Color.White))e.Graphics.FillRectangle(brush,e.Bounds);
  Bitmap b;
  if(!thumbs.TryGetValue(id,out b)){
   if(thumbs.Count>=40){foreach(var i in thumbs.Values)if(i!=null)i.Dispose();thumbs.Clear();}
   thumbs[id]=b=Read(id,160,108);
  }
  int y=e.Bounds.Top+7;
  if(b!=null){
   float k=Math.Max(72f/b.Width,45f/b.Height);
   e.Graphics.DrawImage(b,new Rectangle(9,y,72,45),new RectangleF((b.Width-72/k)/2,(b.Height-45/k)/2,72/k,45/k),GraphicsUnit.Pixel);
  }
  TextRenderer.DrawText(e.Graphics,NameOf(id),Font,new Rectangle(90,y+1,e.Bounds.Width-94,23),active?Berry:ForeColor,TextFormatFlags.EndEllipsis|TextFormatFlags.NoPrefix);
  using(var font=new Font(Font.FontFamily,8.5f))TextRenderer.DrawText(e.Graphics,id==""?"内置壁纸":"本地收藏",font,new Point(90,y+24),Muted);
 }
 void PaintPaper(object sender,PaintEventArgs e){
  if(preview==null)preview=Read(Selected,1100,720);
  if(preview==null)return;
  int w=canvas.Width,h=canvas.Height;
  double z=bars["zoom"].val/100.0;
  double k=z*Math.Max((double)w/preview.Width,(double)h/preview.Height);
  int a=(int)Math.Ceiling(k*preview.Width),b=(int)Math.Ceiling(k*preview.Height);
  e.Graphics.DrawImage(preview,(w-a)*bars["x"].val/100,(h-b)*bars["y"].val/100,a,b);
 }
 void DragPaper(int dx,int dy){
  if(preview==null)return;
  double z=bars["zoom"].val/100.0,w=canvas.Width,h=canvas.Height;
  double k=z*Math.Max(w/preview.Width,h/preview.Height);
  if(Math.Abs(w-k*preview.Width)>1)Set("x",startX+(int)Math.Round(dx*100/(w-k*preview.Width)));
  if(Math.Abs(h-k*preview.Height)>1)Set("y",startY+(int)Math.Round(dy*100/(h-k*preview.Height)));
 }
 void ResetPaper(){Set("x",50);Set("y",50);Set("zoom",100);Set("strength",nocturnal?12:22);if(!nocturnal)Set("rail",12);}
 void Sync(){
  loading=true;Mark(dayButton,!nocturnal);Mark(nightButton,nocturnal);
  list.SelectedIndex=ids.IndexOf(Selected);rename.Enabled=Selected!="";rename.Text=NameOf(Selected);
  title.Text=NameOf(Selected);hint.Text=nocturnal?"夜间构图   /   在「配色与效果」启用":"日间构图   /   放大后可拖动图片";
  bars["strength"].hi=nocturnal?35:45;Set("x",nocturnal?prefs.nightX:prefs.pos);Set("y",nocturnal?prefs.nightY:prefs.vertical);
  Set("zoom",nocturnal?prefs.nightZoom:prefs.zoom);Set("strength",nocturnal?prefs.dim:prefs.strength);
  Set("rail",prefs.rail);bars["rail"].Enabled=!nocturnal;
  Set("blur",prefs.blur);Set("reply",prefs.replyAlpha);Set("user",prefs.userAlpha);
  theme.SelectedIndex=prefs.theme==1?1:0;night.Checked=prefs.night;lite.Checked=prefs.lite;Effects(prefs.effects);
  Set("contentAlpha",prefs.contentAlpha);Set("contentBlur",prefs.contentBlur);follow.Checked=prefs.contentTheme;pause.Checked=prefs.pause;Swatches();loading=false;
  if(preview!=null)preview.Dispose();preview=null;canvas.Invalidate();
 }
 void Swatches(){
  foreach(var b in new[]{railSwatch,accentSwatch}){
   string hex=b==railSwatch?prefs.railColor:prefs.accent;
   if(String.IsNullOrEmpty(hex)||!Regex.IsMatch(hex,"^#[0-9a-fA-F]{6}$"))hex=b==railSwatch?(prefs.theme==1?"#FFEFDF":"#FFE3EF"):"#BD3975";
   b.Text=hex;b.Fill=ColorTranslator.FromHtml(hex);b.Ink=ColorTranslator.FromHtml(hex).GetBrightness()<.58?Color.White:ForeColor;b.Invalidate();
  }
 }
 void Pick(Pill b){
  using(var dialog=new ColorDialog{Color=b.Fill,FullOpen=true}){
   if(dialog.ShowDialog(this)!=DialogResult.OK)return;
   string hex="#"+(dialog.Color.ToArgb()&0xffffff).ToString("X6");
   if(b==railSwatch)prefs.railColor=hex;else prefs.accent=hex;Swatches();Changed();
  }
 }

 void Import(){
  using(var d=new OpenFileDialog{Filter="本地壁纸 |*.png;*.jpg;*.jpeg",RestoreDirectory=true}){
   if(d.ShowDialog(this)!=DialogResult.OK)return;
   try{
    var f=new FileInfo(d.FileName);
    if(!Regex.IsMatch(f.FullName,@"^[A-Za-z]:\\")||new DriveInfo(f.FullName.Substring(0,1)).DriveType!=DriveType.Fixed||f.Length>6291456)throw new Exception();
    byte[] b=File.ReadAllBytes(f.FullName);
    using(var stream=new MemoryStream(b))using(var im=Image.FromStream(stream,false,false)){
     if((long)im.Width*im.Height>20000000||im.Width<1||im.Height<1||
       (im.RawFormat.Guid!=System.Drawing.Imaging.ImageFormat.Png.Guid&&im.RawFormat.Guid!=System.Drawing.Imaging.ImageFormat.Jpeg.Guid))throw new Exception();
    }
    using(var hash=SHA256.Create()){
     var id=BitConverter.ToString(hash.ComputeHash(b)).Replace("-","").ToLowerInvariant();
     string output=Path.Combine(papers,id+".img");
     if(!File.Exists(output))File.WriteAllBytes(output,b);
     album.hidden.Remove(id);if(!ids.Contains(id)){ids.Add(id);album.names[id]=Path.GetFileNameWithoutExtension(f.Name);}Rebuild();Choose(id);
    }
   }catch{MessageBox.Show("请选择本机固定磁盘的 PNG 或 JPEG，最大 6 MB、2000 万像素。");}
  }
 }
 public InternalPanel(){
  Directory.CreateDirectory(papers);
  string saved=File.Exists(file)?file:Path.Combine(home,"settings52.json");if(!File.Exists(saved))saved=Path.Combine(home,"settings51.json");if(!File.Exists(saved))saved=Path.Combine(home,"settings.json");
  try{if(File.Exists(saved))prefs=json.Deserialize<PetalSettings>(File.ReadAllText(saved))??new PetalSettings();}catch{}
  try{string catalog=File.Exists(index)?index:Path.Combine(home,"album52.json");if(!File.Exists(catalog))catalog=Path.Combine(home,"album51.json");if(File.Exists(catalog))album=json.Deserialize<Album>(File.ReadAllText(catalog))??new Album();}catch{}
  if(album.order==null||album.hidden==null||album.views==null||album.names==null)album=new Album();
  ids.Add("");
  foreach(var id in album.order)if(Valid(id)&&!ids.Contains(id)&&!album.hidden.Contains(id))ids.Add(id);
  foreach(string f in Directory.GetFiles(papers,"*.img")){
   var id=Path.GetFileNameWithoutExtension(f);if(Valid(id)&&!ids.Contains(id)&&!album.hidden.Contains(id))ids.Add(id);
  }
  if(!ids.Contains(prefs.light))prefs.light="";
  if(!ids.Contains(prefs.dark))prefs.dark="";
  if(!prefs.glass)prefs.blur=0;
  prefs.pause=false;
  Text="花间画室 5.3  ·  星樱流光";ShowInTaskbar=false;
  Font=new Font("Microsoft YaHei UI",10);BackColor=Color.FromArgb(255,246,249);ForeColor=Color.FromArgb(83,47,66);
  AutoScaleMode=AutoScaleMode.Dpi;AutoScroll=true;ClientSize=new Size(866,634);StartPosition=FormStartPosition.CenterScreen;
  FormBorderStyle=FormBorderStyle.FixedSingle;MaximizeBox=false;DoubleBuffered=true;
  Tell(this,"花间画室",24,11,145,42,20,true).ForeColor=Berry;
  Tell(this,"星樱流光   /   5.3",171,20,173,29,11);
  Put(this,tab,"壁纸收藏",422,18,124,36);Put(this,styleTab,"配色与效果",558,18,130,36);Put(this,contentTab,"内容卡片",700,18,140,36);
  var left=Put(this,new Surface(),"",24,72,288,490);left.BackColor=Color.White;
  Put(left,dayButton,"日间",14,14,125,33);Put(left,nightButton,"夜间",149,14,125,33);
  dayButton.Click+=delegate{nocturnal=false;Sync();};
  nightButton.Click+=delegate{nocturnal=true;Sync();};
  Put(left,list,"",12,61,264,251);list.IntegralHeight=false;list.Height=251;list.BorderStyle=BorderStyle.None;
  list.DrawMode=DrawMode.OwnerDrawFixed;list.ItemHeight=60;list.DrawItem+=Row;
  list.SelectedIndexChanged+=delegate{if(!loading&&list.SelectedIndex>=0)Choose(ids[list.SelectedIndex]);};
  Put(left,rename,"",15,319,180,30);rename.MaxLength=24;
  ButtonOn(left,"改名",202,316,72,delegate{
   if(Selected==""||rename.Text.Trim()=="")return;
   album.names[Selected]=rename.Text.Trim();Rebuild();title.Text=NameOf(Selected);Changed();
  });
  ButtonOn(left,"上移",14,361,58,delegate{MoveBy(-1);});
  ButtonOn(left,"下移",80,361,58,delegate{MoveBy(1);});
  ButtonOn(left,"移除",146,361,58,Remove);ButtonOn(left,"撤销",212,361,62,Undo);
  Mark(ButtonOn(left,"＋  导入本地图片",14,408,260,Import),true);
  Tell(left,"PNG  /  JPEG     ·     单张不超过 6 MB",18,447,260,28,8.5f);
  Put(this,library,"",326,72,514,490);library.BackColor=Color.White;
  Put(library,title,"",20,10,303,32).Font=new Font(Font.FontFamily,13,FontStyle.Bold);
  Put(library,hint,"",21,41,360,24).ForeColor=Muted;
  ButtonOn(library,"重置构图",383,18,110,ResetPaper);
  Put(library,canvas,"",20,76,474,198);canvas.BackColor=Blush;canvas.Cursor=Cursors.SizeAll;canvas.Paint+=PaintPaper;
  canvas.MouseDown+=delegate(object s,MouseEventArgs e){if(e.Button!=MouseButtons.Left)return;drag=true;canvas.Capture=true;start=e.Location;startX=bars["x"].val;startY=bars["y"].val;};
  canvas.MouseMove+=delegate(object s,MouseEventArgs e){if(drag&&canvas.Capture)DragPaper(e.X-start.X,e.Y-start.Y);};
  canvas.MouseUp+=delegate{drag=false;canvas.Capture=false;};
  Range(library,"x","水平位置",22,283,470,0,100,v=>{if(nocturnal)prefs.nightX=v;else prefs.pos=v;});
  Range(library,"y","垂直位置",22,321,470,0,100,v=>{if(nocturnal)prefs.nightY=v;else prefs.vertical=v;});
  Range(library,"zoom","画面缩放",22,359,470,100,200,v=>{if(nocturnal)prefs.nightZoom=v;else prefs.zoom=v;});
  Range(library,"strength","壁纸强度",22,397,470,0,45,v=>{if(nocturnal)prefs.dim=v;else prefs.strength=v;});
  Range(library,"rail","日间侧栏",22,435,470,0,35,v=>prefs.rail=v);
  Put(this,looks,"",326,72,514,490);looks.BackColor=Color.White;looks.Visible=false;
  Tell(looks,"春日配色",22,14,250,36,15,true);
  Put(looks,theme,"",274,18,216,30);theme.DropDownStyle=ComboBoxStyle.DropDownList;
  theme.Items.AddRange(new object[]{"春日信笺 · 樱花粉","午后画室 · 奶油白"});
  theme.SelectedIndexChanged+=delegate{if(!loading){prefs.theme=theme.SelectedIndex;prefs.railColor="";Swatches();Changed();}};
  Tell(looks,"侧栏渐变起色",22,78,200,25,10,true);Tell(looks,"思考程度滑杆",273,78,200,25,10,true);
  Put(looks,railSwatch,"",22,112,216,44);Put(looks,accentSwatch,"",273,112,216,44);
  railSwatch.Click+=delegate{Pick(railSwatch);};accentSwatch.Click+=delegate{Pick(accentSwatch);};
  Range(looks,"user","我的气泡",22,181,468,0,100,v=>prefs.userAlpha=v);
  Range(looks,"reply","回复气泡",22,225,468,0,100,v=>prefs.replyAlpha=v);
  Range(looks,"blur","输入框柔焦",22,269,468,0,12,v=>{prefs.blur=v;prefs.glass=v>0;});
  Tell(looks,"特效强度",22,308,95,32,9.5f,true);
  for(int i=0;i<4;i++){int level=i;choices[i]=ButtonOn(looks,levels[i],122+94*i,309,86,delegate{Effects(level);});}
  Put(looks,effectHint,"",22,346,469,27).ForeColor=Muted;
  Put(looks,lite,"轻量模式",22,380,209,32);
  lite.CheckedChanged+=delegate{prefs.lite=lite.Checked;Effects(prefs.effects);};
  Put(looks,night,"启用深色模式壁纸",272,380,223,32);
  night.CheckedChanged+=delegate{prefs.night=night.Checked;Changed();};
  ButtonOn(looks,"恢复默认配色与效果",22,425,200,delegate{
   prefs.effects=1;prefs.theme=0;prefs.railColor="";prefs.accent="#BD3975";prefs.blur=6;prefs.glass=true;prefs.userAlpha=75;prefs.replyAlpha=45;prefs.lite=false;prefs.night=false;
   Sync();Changed();
  });
  Put(this,contentPage,"",326,72,514,490);contentPage.BackColor=Color.White;
  Tell(contentPage,"内容卡片",22,14,225,42,15,true);
  Put(contentPage,follow,"背景跟随主题",300,20,193,32);
  follow.CheckedChanged+=delegate{prefs.contentTheme=follow.Checked;Changed();};
  Range(contentPage,"contentAlpha","不透明度",22,83,468,0,100,v=>prefs.contentAlpha=v);
  Range(contentPage,"contentBlur","内容柔焦",22,133,468,0,8,v=>prefs.contentBlur=v);
  Tell(contentPage,"轻量模式下不启用内容柔焦。关闭跟随主题可恢复原生背景。",22,180,472,48,9);
  Tell(contentPage,"浅色模式下的内容配色",22,243,460,35,11,true);
  string[] titles={"纯文本   ·   樱花白","代码   ·   浅粉灰","Markdown   ·   奶白","配置文件   ·   灰玫瑰"};
  string[] colors={"#FFF5F9","#F8F3F7","#FFFAF2","#FAF0F4"};
  for(int i=0;i<4;i++){var tile=Tell(contentPage,"   "+titles[i],22+i%2*240,289+i/2*48,226,38,9.5f);tile.BackColor=ColorTranslator.FromHtml(colors[i]);}
  Tell(contentPage,"保留代码语法高亮和 Diff 原生配色。",22,388,465,30,9);
  ButtonOn(contentPage,"恢复默认内容样式",22,430,196,delegate{prefs.contentTheme=true;prefs.contentAlpha=65;prefs.contentBlur=3;Sync();Changed();});
  contentTab.Click+=delegate{library.Visible=looks.Visible=false;contentPage.Visible=true;Mark(tab,false);Mark(styleTab,false);Mark(contentTab,true);};
  Action<bool> switchTab=delegate(bool design){
   contentPage.Visible=false;Mark(contentTab,false);looks.Visible=design;library.Visible=!design;Mark(tab,!design);Mark(styleTab,design);
  };
  tab.Click+=delegate{switchTab(false);};styleTab.Click+=delegate{switchTab(true);};switchTab(false);
  Put(this,version,"等待客户端连接",24,571,440,25).ForeColor=Berry;
  Put(this,status,"设置自动保存到本机",24,596,459,26).ForeColor=Muted;
  Put(this,pause,"暂停美化",476,580,114,32);pause.CheckedChanged+=delegate{prefs.pause=pause.Checked;Changed();};
  ButtonOn(this,"收回托盘",593,581,99,Hide);
  ButtonOn(this,"恢复并退出",705,581,135,Close);
  debounce.Tick+=delegate{Apply();};Rebuild();Sync();

  tray.Text=Text;tray.Icon=SystemIcons.Information;try{var ico=Path.Combine(home,"ChatGPT.ico");if(File.Exists(ico)){Icon=new Icon(ico);tray.Icon=Icon;}}catch{}
  var menu=new ContextMenuStrip();
  Action open=delegate{Show();WindowState=FormWindowState.Normal;Activate();};
  menu.Items.Add("打开花间画室",null,delegate{open();});
  menu.Items.Add("春日信笺",null,delegate{theme.SelectedIndex=0;pause.Checked=false;});
  menu.Items.Add("午后奶油",null,delegate{theme.SelectedIndex=1;pause.Checked=false;});
  var toggle=menu.Items.Add("暂停美化",null,delegate{pause.Checked=!pause.Checked;});
  menu.Opening+=delegate{toggle.Text=pause.Checked?"继续美化":"暂停美化";};
  var fxMenu=new ToolStripMenuItem("星樱流光");
  for(int i=0;i<levels.Length;i++){int level=i;fxMenu.DropDownItems.Add(levels[i],null,delegate{Effects(level);});}
  menu.Items.Add(fxMenu);
  menu.Opening+=delegate{
   fxMenu.Enabled=!prefs.lite;
   for(int i=0;i<4;i++)((ToolStripMenuItem)fxMenu.DropDownItems[i]).Checked=i==prefs.effects;
  };
  menu.Items.Add("切换轻量模式",null,delegate{lite.Checked=!lite.Checked;});
  menu.Items.Add(new ToolStripSeparator());
  menu.Items.Add("检查并重载样式",null,delegate{
   open();status.Text="正在检查当前窗口的样式…";
   try{Console.WriteLine(":refresh");Console.Out.Flush();}catch{status.Text="未连接，请打开维护中心。";}
  });
  menu.Items.Add("维护中心",null,delegate{Studio.Maintenance();});
  menu.Items.Add("恢复原生显示并退出",null,delegate{Close();});
  tray.ContextMenuStrip=menu;tray.DoubleClick+=delegate{open();};
  Resize+=delegate{if(WindowState==FormWindowState.Minimized)Hide();};
  FormClosing+=delegate{if(debounce.Enabled)Apply();};
 }
 protected override void SetVisibleCore(bool show){
  if(show&&!ready){
   ready=true;CreateHandle();tray.Visible=true;
   System.Threading.Tasks.Task.Factory.StartNew(ReadStatus);return;
  }
  base.SetVisibleCore(show);
  if(!show)ReleaseImages();
 }
 void ReadStatus(){
  try{
   string line;
   while((line=Console.ReadLine())!=null&&line!="exit"){
    string msg=line;
    BeginInvoke((Action)delegate{
     if(msg.StartsWith("full ")||msg.StartsWith("basic ")){
      version.Text=msg.StartsWith("full ")?"客户端 "+msg.Substring(5)+"   ·   标记匹配":"基础背景模式  "+msg.Substring(6);
      tray.Text="星樱流光 5.3 · "+version.Text;
     }else if(msg=="reloaded")status.Text=pause.Checked?"检查完成。美化仍处于暂停状态。":"已检查窗口并补回缺失的样式。";
     else if(msg=="disconnected")status.Text="暂时没有可用主窗口，请在主窗口重新检查。";
     else status.Text=msg=="applied"?(pause.Checked?"已暂停，随时可恢复。":"客户端已确认样式。"):msg=="invalid"?"图片无效，请切换回春樱渐变。":"样式异常，已请求撤销。";
    });
   }
   BeginInvoke((Action)Close);
  }catch(Exception){}
 }
 void ReleaseImages(){
  if(preview!=null){preview.Dispose();preview=null;}
  foreach(var b in thumbs.Values)if(b!=null)b.Dispose();thumbs.Clear();
 }
 protected override void Dispose(bool disposing){
  if(disposing){ReleaseImages();debounce.Dispose();tray.Visible=false;tray.Dispose();}
  base.Dispose(disposing);
 }
}
