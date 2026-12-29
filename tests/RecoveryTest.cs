using System;
using System.IO;
using System.Linq;
using System.Text;

// Only the generated files in a new temporary folder are touched.
class RecoveryTest {
 static void Need(bool valid,string name){if(!valid)throw new Exception(name);}
 static void ExpectFailure(Action work,string name){bool caught=false;try{work();}catch{caught=true;}Need(caught,name);}
 static void Main(){
  string root=Path.Combine(Path.GetTempPath(),"Studio-Care-"+Guid.NewGuid().ToString("N"));
  Directory.CreateDirectory(root);
  try{
   bool live=true;
   var files=new CareFiles(root,false,()=>live);
   files.Expected.Add("Launch.cjs",Encoding.UTF8.GetBytes("expected"));
   files.Expected.Add("Session.cjs",Encoding.UTF8.GetBytes("sample"));
   var a=Path.Combine(root,"Launch.cjs");var b=Path.Combine(root,"Session.cjs");
   var unrelated=Path.Combine(root,"keep.txt");File.WriteAllText(unrelated,"untouched");
   File.WriteAllText(a,"manual-edit");
   var diff=files.Differences();Need(diff.Length==2,"missing and modified");
   ExpectFailure(()=>files.Repair(false,diff),"avoid live replacement");live=false;
   ExpectFailure(()=>files.Repair(false,new string[0]),"user confirmed an older list");
   Need(files.Repair(false,diff)==2&&files.Differences().Length==0,"restore both");
   Need(files.Repair(false,files.Differences())==0,"no-op");
   var index=Directory.GetFiles(root,"index.txt",SearchOption.AllDirectories).Single();
   string original=File.ReadAllText(index);
   File.WriteAllText(index,original.Replace("Launch.cjs","..\\keep.txt"));
   ExpectFailure(()=>files.Repair(true,null),"refuse traversal");
   File.WriteAllText(index,original);
   var backup=Path.Combine(Path.GetDirectoryName(index),"Launch.cjs.bak");
   File.WriteAllText(backup,"tamper");
   ExpectFailure(()=>files.Repair(true,null),"reject corrupt backup");
   File.WriteAllText(backup,"manual-edit");
   File.WriteAllText(a,"work after repair");
   ExpectFailure(()=>files.Repair(true,null),"preserve subsequent edits");
   File.WriteAllBytes(a,files.Expected["Launch.cjs"]);
   Need(files.Repair(true,null)==2&&!files.CanUndo(),"undo");
   Need(!File.Exists(b)&&File.ReadAllText(a)=="manual-edit","original state restored");
   Directory.CreateDirectory(b);
   ExpectFailure(()=>files.Repair(false,diff),"destination is a directory");
   Need(File.ReadAllText(a)=="manual-edit"&&!files.CanUndo(),"rollback on failed write");
   Need(File.ReadAllText(unrelated)=="untouched","unrelated files");
   Console.WriteLine("Repair, undo, backup checks, allowlist and failed-write rollback OK");
  }finally{Directory.Delete(root,true);}
 }
}
