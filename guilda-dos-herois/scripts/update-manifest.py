import hashlib,json,sys,pathlib
apk=pathlib.Path(sys.argv[1]); data=apk.read_bytes()
manifest={"package":"br.com.efg.guildadosherois","versionCode":10,"versionName":"0.10.0","asset":"guilda.apk","size":len(data),"sha256":hashlib.sha256(data).hexdigest(),"certificateSha256":"306e38ae5212036d3617e473a36f8a66562acb185cc33b7d89955f95fbfced10"}
pathlib.Path(sys.argv[2]).write_text(json.dumps(manifest,indent=2)+"\n")
