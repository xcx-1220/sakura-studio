using System;
using System.Drawing;
using System.Windows.Forms;
using System.Runtime.InteropServices;
// A 1:1 Windows magnifier transforms a bounded display region.
// No screen pixels enter the application's address space through this API.
sealed class Rose:Form{
 [DllImport("Magnification.dll")]static extern bool MagInitialize();
 [DllImport("Magnification.dll")]static extern bool MagUninitialize();
 [DllImport("Magnification.dll",SetLastError=true)]static extern bool MagSetWindowSource(IntPtr m,Box b);
 [DllImport("Magnification.dll",SetLastError=true)]static extern bool MagSetColorEffect(IntPtr m,float[] matrix);
 [DllImport("Magnification.dll",SetLastError=true)]static extern bool MagSetWindowFilterList(IntPtr m,int mode,int count,IntPtr[] exclusions);
 [DllImport("user32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr CreateWindowEx(int ex,string cls,string title,int style,int x,int y,int w,int h,IntPtr parent,IntPtr menu,IntPtr inst,IntPtr param);
 [DllImport("user32.dll")]static extern bool SetLayeredWindowAttributes(IntPtr h,uint key,byte alpha,int flags);
 [DllImport("user32.dll")]static extern bool SetWindowPos(IntPtr h,IntPtr prior,int x,int y,int w,int height,int flags);
 [DllImport("user32.dll")]static extern bool ShowWindow(IntPtr h,int cmd);
 [DllImport("user32.dll")]static extern bool InvalidateRect(IntPtr h,IntPtr r,bool clear);
 [StructLayout(LayoutKind.Sequential)]struct Box {public int l,t,r,b;}
 protected override CreateParams CreateParams {get{var p=base.CreateParams;p.ExStyle|=0x80800A0;return p;}}
 IntPtr mag;bool active; Rectangle previous; Color lastColor;
 [DllImport("user32.dll")]static extern IntPtr GetWindow(IntPtr h,int relation);
 [DllImport("user32.dll")]static extern bool IsWindowVisible(IntPtr h);
 public bool ShownNow {get{return IsHandleCreated&&IsWindowVisible(Handle);}}
 public static Rectangle Zone(Rectangle client,float scale,int rail,int offsetX,int offsetY){
  // At 125% the user's 1220px window has a 270px rail and an 830px composer.
  // The picker sits over the right end of the composer, centred ~137 DIPs from it.
  int side=Math.Min((int)(rail*scale),client.Width/2);
  int right=client.Right-Math.Max((int)(46*scale),(client.Width-side-(int)(672*scale))/2);
  int center=right+(int)((offsetX-137)*scale);
  var zone=new Rectangle(center-(int)(184*scale),client.Bottom-(int)((offsetY+183)*scale),
    (int)(338*scale),(int)(159*scale));
  return Rectangle.Intersect(zone,client);
 }
 public Rose(){FormBorderStyle=FormBorderStyle.None;ShowInTaskbar=false;StartPosition=FormStartPosition.Manual;}
 static void Need(bool ok,string part){if(!ok)throw new Exception(part+" "+Marshal.GetLastWin32Error());}
 public static float[] Matrix(Color accent){
  // Zero on greys and #FFEDF4. Exactly one on #0285FF.
  float r=(accent.R-2)/3113f,g=(accent.G-133)/3113f,b=(accent.B-255)/3113f;
  return new float[]{1-7*r,-7*g,-7*b,0,0, -11*r,1-11*g,-11*b,0,0,
   18*r,18*g,1+18*b,0,0, 0,0,0,1,0, 0,0,0,0,1};
 }
 public void Display(Rectangle rect,IntPtr prior,Color accent){
  if(rect.Width<2||rect.Height<2){Clear();return;}
  if(mag==IntPtr.Zero){
   active=MagInitialize();Need(active,"init");
   Need(SetLayeredWindowAttributes(Handle,0,255,2),"layer");
   mag=CreateWindowEx(0,"Magnifier","",0x50000000,0,0,rect.Width,rect.Height,Handle,IntPtr.Zero,IntPtr.Zero,IntPtr.Zero);
   Need(mag!=IntPtr.Zero,"mag");
   var excluded=prior==IntPtr.Zero?new[]{Handle}:new[]{Handle,prior};
   Need(MagSetWindowFilterList(mag,0,excluded.Length,excluded),"filter");
  }
  if(lastColor!=accent){
   Need(MagSetColorEffect(mag,Matrix(accent)),"matrix");lastColor=accent;
  }
  if(previous!=rect||!ShownNow||GetWindow(Handle,3)!=prior){
   Need(SetWindowPos(mag,IntPtr.Zero,0,0,rect.Width,rect.Height,0x14),"size");
   Need(SetWindowPos(Handle,prior,rect.X,rect.Y,rect.Width,rect.Height,0x210),"position");
  }
  Need(MagSetWindowSource(mag,new Box{l=rect.Left,t=rect.Top,r=rect.Right,b=rect.Bottom}),"source");
  if(!ShownNow)Need(SetWindowPos(Handle,prior,rect.X,rect.Y,rect.Width,rect.Height,0x250),"show");
  previous=rect;InvalidateRect(mag,IntPtr.Zero,false);
 }
 public void Clear(){if(ShownNow)ShowWindow(Handle,0);previous=Rectangle.Empty;}
 protected override void Dispose(bool disposing){base.Dispose(disposing);if(active){MagUninitialize();active=false;}}
}
