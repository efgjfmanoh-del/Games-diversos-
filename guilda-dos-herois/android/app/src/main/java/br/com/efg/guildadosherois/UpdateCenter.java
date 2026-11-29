package br.com.efg.guildadosherois;
import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.database.Cursor;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import androidx.core.content.FileProvider;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.concurrent.*;

public final class UpdateCenter {
    private static final String ROOT="https://github.com/efgjfmanoh-del/Games-diversos-/releases/download/guilda-rc/";
    private static final String PACKAGE="br.com.efg.guildadosherois";
    private static final String CERT="306e38ae5212036d3617e473a36f8a66562acb185cc33b7d89955f95fbfced10";
    private static final int INSTALLED=10;
    private final Activity activity;
    private final DownloadManager dm;
    private final SharedPreferences prefs;
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private volatile boolean checking=false, available=false, ready=false, verifying=false;
    private volatile String message="Verifique o canal de testes RC.";
    private volatile int progress=0, version=0;
    private volatile long size=0,id=-1;
    private volatile String hash="";
    UpdateCenter(Activity a){activity=a;dm=(DownloadManager)a.getSystemService(Context.DOWNLOAD_SERVICE);prefs=a.getSharedPreferences("guilda-updates",0);id=prefs.getLong("id",-1);version=prefs.getInt("version",0);size=prefs.getLong("size",0);hash=prefs.getString("hash","");available=version>INSTALLED&&validMeta();if(id>=0&&!available){dm.remove(id);id=-1;clear();}}
    private boolean validMeta(){return size>0&&size<=300L*1024*1024&&hash.matches("[a-f0-9]{64}");}
    private File file(){return new File(activity.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS),"guilda-"+version+".apk");}
    private void clear(){prefs.edit().clear().apply();}
    private void persist(){prefs.edit().putLong("id",id).putInt("version",version).putLong("size",size).putString("hash",hash).apply();}
    private static String hex(byte[] data){StringBuilder b=new StringBuilder();for(byte v:data)b.append(String.format(java.util.Locale.ROOT,"%02x",v&255));return b.toString();}
    @JavascriptInterface public synchronized void check(){if(checking||id>=0)return;checking=true;message="Consultando canal Guilda…";io.execute(()->{HttpURLConnection c=null;try{c=(HttpURLConnection)new URL(ROOT+"update.json").openConnection();c.setConnectTimeout(15000);c.setReadTimeout(15000);c.setInstanceFollowRedirects(false);int redirects=0;while(c.getResponseCode()/100==3&&redirects++<5){URL next=new URL(c.getURL(),c.getHeaderField("Location"));String host=next.getHost();if(!"https".equals(next.getProtocol())||!(host.equals("github.com")||host.endsWith(".githubusercontent.com")))throw new IOException("Redirecionamento não permitido");c.disconnect();c=(HttpURLConnection)next.openConnection();c.setConnectTimeout(15000);c.setReadTimeout(15000);c.setInstanceFollowRedirects(false);}if(c.getResponseCode()==404){available=false;message="Nenhuma atualização publicada no canal de testes RC.";return;}if(c.getResponseCode()!=200)throw new IOException("HTTP "+c.getResponseCode());ByteArrayOutputStream data=new ByteArrayOutputStream();try(InputStream in=c.getInputStream()){byte[] buf=new byte[2048];int n;while((n=in.read(buf))!=-1){data.write(buf,0,n);if(data.size()>16384)throw new IOException("Manifesto muito grande");}}JSONObject m=new JSONObject(data.toString("UTF-8"));if(!PACKAGE.equals(m.getString("package"))||!CERT.equals(m.getString("certificateSha256"))||!"guilda.apk".equals(m.getString("asset")))throw new IOException("Manifesto de outro jogo ou assinatura");int v=m.getInt("versionCode");long len=m.getLong("size");String sha=m.getString("sha256");if(len<=0||len>300L*1024*1024||!sha.matches("[a-f0-9]{64}"))throw new IOException("Metadados inválidos");version=v;size=len;hash=sha;available=v>INSTALLED;persist();message=available?"Nova versão "+m.getString("versionName")+" disponível.":"Aplicativo atualizado."; }catch(Exception e){message="Não foi possível consultar o canal. Tente novamente.";}finally{if(c!=null)c.disconnect();checking=false;}});}
    @JavascriptInterface public synchronized void download(){if(!available||checking||id>=0||!validMeta())return;try{File f=file();if(f.exists()&&!f.delete())throw new IOException("Arquivo anterior");DownloadManager.Request request=new DownloadManager.Request(Uri.parse(ROOT+"guilda.apk"));request.setTitle("Guilda dos Heróis");request.setDescription("Atualização do jogo");request.setMimeType("application/vnd.android.package-archive");request.setAllowedOverMetered(true);request.setAllowedOverRoaming(false);request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);request.setDestinationInExternalFilesDir(activity,Environment.DIRECTORY_DOWNLOADS,f.getName());id=dm.enqueue(request);ready=false;progress=0;persist();message="Download iniciado em segundo plano.";}catch(Exception e){message="Não foi possível iniciar o download.";}}
    private synchronized void refresh(){if(id<0||verifying||ready)return;try(Cursor c=dm.query(new DownloadManager.Query().setFilterById(id))){if(c==null||!c.moveToFirst()){id=-1;persist();message="Download interrompido. Tente novamente.";return;}int st=c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));long done=c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));progress=(int)Math.min(100,100*done/Math.max(1,size));if(st==DownloadManager.STATUS_SUCCESSFUL){verifying=true;message="Verificando integridade e assinatura…";io.execute(()->{try{verify();ready=true;progress=100;message="Atualização verificada. Pronta para instalar.";}catch(Exception e){dm.remove(id);id=-1;persist();progress=0;message="APK inválido ou assinatura divergente. Baixe novamente.";}finally{verifying=false;}});}else if(st==DownloadManager.STATUS_FAILED){dm.remove(id);id=-1;persist();message="Download falhou. Tente novamente.";}else message=st==DownloadManager.STATUS_PAUSED?"Download pausado; Android retomará quando possível.":"Baixando… "+progress+"%";}catch(Exception e){message="Não foi possível consultar o download.";}}
    private void verify()throws Exception{File f=file();if(f.length()!=size)throw new IOException("Tamanho");MessageDigest md=MessageDigest.getInstance("SHA-256");try(InputStream in=new FileInputStream(f)){byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1)md.update(b,0,n);}if(!hash.equals(hex(md.digest())))throw new IOException("Hash");PackageInfo pi=activity.getPackageManager().getPackageArchiveInfo(f.getAbsolutePath(),PackageManager.GET_SIGNATURES);if(pi==null||!PACKAGE.equals(pi.packageName)||pi.versionCode!=version||pi.versionCode<=INSTALLED||pi.signatures==null||pi.signatures.length!=1||!CERT.equals(hex(MessageDigest.getInstance("SHA-256").digest(pi.signatures[0].toByteArray()))))throw new IOException("Pacote, versão ou certificado");}
    @JavascriptInterface public String status(){refresh();JSONObject o=new JSONObject();try{o.put("message",message);o.put("progress",progress);o.put("available",available);o.put("busy",checking||verifying||id>=0);o.put("ready",ready);}catch(Exception ignored){}return o.toString();}
    @JavascriptInterface public void install(){if(!ready)return;activity.runOnUiThread(()->{try{if(Build.VERSION.SDK_INT>=26&&!activity.getPackageManager().canRequestPackageInstalls()){activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+PACKAGE)));message="Autorize a instalação e toque em Instalar novamente.";return;}Uri uri=FileProvider.getUriForFile(activity,PACKAGE+".updates",file());Intent intent=new Intent(Intent.ACTION_VIEW);intent.setDataAndType(uri,"application/vnd.android.package-archive");intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);activity.startActivity(intent);}catch(Exception e){message="Instalação indisponível. Confira as permissões.";}});}
    void close(){io.shutdown();}
}
