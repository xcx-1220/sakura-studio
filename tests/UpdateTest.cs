using System;
using System.IO;
using System.Text;
using System.Linq;
using System.IO.Compression;

class UpdateTest {
 static void ExpectFailure(Action work){
  try{work();}catch(InvalidDataException){return;}
  throw new Exception("Update validation did not fail closed");
 }
 static void Main(){
  string name="Sakura-Studio-5.3-Petal-1.2-win-x64.zip",tag="v5.3.1.2";
  string item="{\"tag_name\":\""+tag+"\",\"draft\":false,\"prerelease\":false,\"assets\":[{\"name\":\""+name+"\",\"state\":\"uploaded\",\"size\":1234,\"digest\":\"sha256:"+new string('a',64)+"\",\"browser_download_url\":\""+CareUpdate.Site+"/releases/download/"+tag+"/"+name+"\"}]}";
  var parsed=CareUpdate.Parse(item);
  var fallback=CareUpdate.FromChecksum(tag,new string('a',64)+"  "+name+"\n");
  if(fallback.Download!=parsed.Download||fallback.Digest!=parsed.Digest)throw new Exception("Release page mismatch");
  ExpectFailure(()=>CareUpdate.FromChecksum(tag,"bad  "+name));
  ExpectFailure(()=>CareUpdate.FromChecksum("../other",new string('a',64)+"  "+name));
  if(parsed.Version.ToString()!="5.3.1.2"||parsed.FileName!=name)throw new Exception("Wrong version");
  ExpectFailure(()=>CareUpdate.Parse(item.Replace("github.com","github.com.example.invalid")));
  ExpectFailure(()=>CareUpdate.Parse(item.Replace("sha256:","")));
  ExpectFailure(()=>CareUpdate.Parse(item.Replace("\"draft\":false","\"draft\":true")));
  ExpectFailure(()=>CareUpdate.Parse(item.Replace("\"prerelease\":false","\"prerelease\":true")));
  foreach(string url in new[]{"http://github.com/download","https://github.com:4431","https://github.com.example.invalid","https://github.com@example.invalid"}){
   if(CareUpdate.Trusted(new Uri(url)))throw new Exception("Invalid download address");
  }
  foreach(string nameInZip in new[]{"../test","app/../../x","app/config.toml","app/other.exe","/path","app/session.cjs:alt","app/..\\file","app/runtime/unknown.exe"})
   ExpectFailure(()=>CareUpdate.EntryName("Sakura-Studio/"+nameInZip));
  string root=Path.Combine(Path.GetTempPath(),"Care-Update-"+Guid.NewGuid().ToString("N"));
  Directory.CreateDirectory(root);
  try{
   ExpectFailure(()=>parsed.Unpack(new byte[]{1,2,3},root));
   using(var mem=new MemoryStream()){
    using(var zip=new ZipArchive(mem,ZipArchiveMode.Create,true,Encoding.UTF8)){
     foreach(string file in new[]{"SakuraStudio.exe","SakuraCare.exe","app/runtime/node.exe","app/runtime/LICENSE","app/ShellIcon.exe","app/Health.cjs","app/Check.cjs","app/Launch.cjs","app/Design.cjs","app/Session.cjs","app/Content.cjs","app/Bloom.css","app/Desktop.css","app/Pages.css","app/spring.css","app/Transitions.css"})
      using(var output=zip.CreateEntry("Sakura-Studio/"+file).Open())output.WriteByte(0);
    }
    var content=mem.ToArray();parsed.Digest=CareFiles.Hash(content);
    string path=parsed.Unpack(content,root);
    if(!File.Exists(Path.Combine(path,"SakuraCare.exe")))throw new Exception("Missing staged program");
    bool protectedOld=false;try{parsed.Unpack(content,root);}catch(IOException){protectedOld=true;}
    if(!protectedOld)throw new Exception("Existing install would be overwritten");
   }
  }finally{Directory.Delete(root,true);}
  Console.WriteLine("Update metadata, source, digest, archive paths and side by side installation OK");
 }
}
