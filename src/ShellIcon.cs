using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
public class ShellIcon {
 [StructLayout(LayoutKind.Sequential,Pack=4)] public struct Key {public Guid format; public int id;}
 [StructLayout(LayoutKind.Explicit,Size=24)] public struct Variant {[FieldOffset(0)] public ushort type;[FieldOffset(8)] public IntPtr ptr;}
 [ComImport,Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
 public interface Store {void Count(out uint n); void At(uint i,out Key k);void Get(ref Key k,out Variant v); void Set(ref Key k,ref Variant v);void Commit();}
 [DllImport("shell32.dll")]static extern int SHGetPropertyStoreForWindow(IntPtr h,ref Guid id,out Store s);
 [DllImport("ole32.dll")]static extern int PropVariantClear(ref Variant v);

 static Key K(int i){return new Key{format=new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"),id=i};}
 static string Read(Store s,int i){Key k=K(i);Variant v;s.Get(ref k,out v);try{return v.type==31?Marshal.PtrToStringUni(v.ptr):"";}finally{PropVariantClear(ref v);}}
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out int pid);
 [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,System.Text.StringBuilder b,int n);
 const string AppId="OpenAI.Codex_2p2nqsd0c76g0!App";
 public static bool Apply(Process p) {
  var h=p.MainWindowHandle;int owner;
  if(h==IntPtr.Zero||!IsWindowVisible(h)||GetWindowThreadProcessId(h,out owner)==0||owner!=p.Id)return false;
  var name=new System.Text.StringBuilder(128);GetClassName(h,name,128);
  if(name.ToString()!="Chrome_WidgetWin_1")return false;
  Store s;Guid g=typeof(Store).GUID;Marshal.ThrowExceptionForHR(SHGetPropertyStoreForWindow(h,ref g,out s));
  try{
   var old=Read(s,5);if(old!="")return old==AppId;
   Key k=K(5);var v=new Variant{type=31,ptr=Marshal.StringToCoTaskMemUni(AppId)};
   try{s.Set(ref k,ref v);s.Commit();}finally{PropVariantClear(ref v);}
   return Read(s,5)==AppId;
  }finally{Marshal.ReleaseComObject(s);}
 }
 [STAThread]public static int Main(string[] args){
  int pid;if(args.Length!=1||!int.TryParse(args[0],out pid))return 1;
  try{using(var p=Process.GetProcessById(pid)){
   if(!System.Text.RegularExpressions.Regex.IsMatch(p.MainModule.FileName,@"^[a-z]:\\Program Files\\WindowsApps\\OpenAI\.Codex_[\d.]+_x64__2p2nqsd0c76g0\\app\\ChatGPT\.exe$",System.Text.RegularExpressions.RegexOptions.IgnoreCase))return 2;
   for(int i=0;i<40&&!p.HasExited;i++){
    p.Refresh();if(Apply(p))return 0;
    if(p.WaitForExit(400))break;
   }
  }}catch{return 3;}
  return 4;
 }

}
