package br.com.efg.cawboycity;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.View;
import android.view.WindowInsets;
import android.os.Build;
import android.graphics.Color;

public class MainActivity extends Activity {
    private static final String GAME = "https://appassets.androidplatform.net/index.html";
    private WebView web;
    private UpdateCenter updater;
    private volatile boolean advancing=false, paused=false;
    private final android.os.Handler pumpHandler=new android.os.Handler(android.os.Looper.getMainLooper());
    private final Runnable pump=new Runnable(){@Override public void run(){if(!advancing||web==null)return;if(paused)web.evaluateJavascript("window.__efgBackgroundPump&&window.__efgBackgroundPump()",null);pumpHandler.postDelayed(this,1000);}};
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(18,27,32));
        setContentView(web);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            web.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(safe.left,safe.top,safe.right,safe.bottom);
                return insets;
            });
            web.requestApplyInsets();
        }
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        // Game gestures must not open Android's text context toolbar. Keep editing in the city-name field.
        web.setOnLongClickListener(v -> {
            WebView.HitTestResult hit = web.getHitTestResult();
            return hit == null || hit.getType() != WebView.HitTestResult.EDIT_TEXT_TYPE;
        });
        web.setWebChromeClient(new WebChromeClient());
        updater = new UpdateCenter(this);
        web.addJavascriptInterface(updater, "EFGUpdate");
        web.addJavascriptInterface(new Diagnostics(), "EFGDiagnostics");
        web.addJavascriptInterface(new AdvanceBridge(), "EFGAdvance");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return !GAME.equals(request.getUrl().toString()); }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                android.net.Uri uri = request.getUrl();
                String path = uri.getPath();
                if ("https".equals(uri.getScheme()) && "appassets.androidplatform.net".equals(uri.getAuthority())
                        && path != null && uri.getQuery() == null
                        && (path.matches("/(?:index\\.html|(?:sim|town|world|game|babylon|visual-engine|babylonjs\\.loaders\\.min|meshopt_decoder)\\.js)")
                            || path.matches("/graphics/(?:manifest\\.json|[a-z-]+\\.glb)"))) {
                    String file = path.substring(1);
                    String type = file.endsWith(".glb") ? "model/gltf-binary" : file.endsWith(".json") ? "application/json"
                        : file.endsWith(".js") ? "application/javascript" : "text/html";
                    try { return new WebResourceResponse(type,file.endsWith(".glb") ? null : "UTF-8",getAssets().open(file)); }
                    catch (java.io.IOException ignored) {}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",java.util.Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));
            }
        });
        immersive();
        web.loadUrl(GAME);
    }
    private void immersive(){
        if(Build.VERSION.SDK_INT>=30){
            android.view.WindowInsetsController c=getWindow().getInsetsController();
            if(c!=null){c.hide(WindowInsets.Type.systemBars());c.setSystemBarsBehavior(android.view.WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);}
        }else{getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_LAYOUT_STABLE);}
    }
    @Override public void onWindowFocusChanged(boolean focused){super.onWindowFocusChanged(focused);if(focused)immersive();}
    private class Diagnostics {
        @JavascriptInterface public void exportReport(String json) {
            if(json==null || json.length()>4000000) return;
            runOnUiThread(()->{try{
                java.io.File dir=new java.io.File(getExternalFilesDir(android.os.Environment.DIRECTORY_DOWNLOADS),"diagnostics");dir.mkdirs();
                java.io.File f=new java.io.File(dir,"cawboy-diagnostics-"+System.currentTimeMillis()+".json");
                try(java.io.FileOutputStream out=new java.io.FileOutputStream(f)){out.write(json.getBytes(java.nio.charset.StandardCharsets.UTF_8));}
                android.widget.Toast.makeText(MainActivity.this,"Relatório salvo: "+f.getName(),android.widget.Toast.LENGTH_LONG).show();
            }catch(Exception e){android.widget.Toast.makeText(MainActivity.this,"Falha ao exportar relatório",android.widget.Toast.LENGTH_LONG).show();}});
        }
    }
    private class AdvanceBridge {
        @JavascriptInterface public void start(String name){
            advancing=true;AdvanceService.cancelled=false;
            runOnUiThread(()->{if(isFinishing()||isDestroyed())return;
                try{android.content.Intent i=new android.content.Intent(MainActivity.this,AdvanceService.class).putExtra("city",name);
                    if(Build.VERSION.SDK_INT>=26)startForegroundService(i);else startService(i);
                }catch(Exception e){android.util.Log.w("CawboyAdvance","Foreground service unavailable; checkpoint recovery enabled",e);}
                pumpHandler.removeCallbacks(pump);pumpHandler.post(pump);
                if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED&&!getPreferences(MODE_PRIVATE).getBoolean("advance-notification-asked",false)){getPreferences(MODE_PRIVATE).edit().putBoolean("advance-notification-asked",true).apply();requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},301);}
            });
        }
        @JavascriptInterface public boolean cancelled(){return AdvanceService.cancelled;}
        @JavascriptInterface public void progress(int percent){AdvanceService.report(Math.max(0,Math.min(100,percent)));}
        @JavascriptInterface public void finish(boolean completed){advancing=false;runOnUiThread(()->{
            pumpHandler.removeCallbacks(pump);stopService(new android.content.Intent(MainActivity.this,AdvanceService.class));
            if(paused&&web!=null){web.onPause();web.pauseTimers();}
        });}
    }
    @Override protected void onPause() { paused=true;if(web!=null&&!advancing){web.onPause();web.pauseTimers();} super.onPause(); }
    @Override protected void onResume() { super.onResume();paused=false;if(web!=null){web.resumeTimers();web.onResume();} }
    @Override protected void onDestroy() { advancing=false;pumpHandler.removeCallbacks(pump);stopService(new android.content.Intent(this,AdvanceService.class));if(web!=null){web.removeJavascriptInterface("EFGAdvance");web.removeJavascriptInterface("EFGUpdate");web.destroy();web=null;} if(updater!=null)updater.close(); super.onDestroy(); }
}
