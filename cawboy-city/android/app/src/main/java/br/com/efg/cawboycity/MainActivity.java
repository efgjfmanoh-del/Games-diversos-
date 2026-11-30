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
        web.setWebChromeClient(new WebChromeClient());
        updater = new UpdateCenter(this);
        web.addJavascriptInterface(updater, "EFGUpdate");
        web.addJavascriptInterface(new Diagnostics(), "EFGDiagnostics");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return !GAME.equals(request.getUrl().toString()); }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                String file = GAME.equals(url) ? "index.html" : url.equals("https://appassets.androidplatform.net/sim.js") ? "sim.js" : url.equals("https://appassets.androidplatform.net/game.js") ? "game.js" : url.equals("https://appassets.androidplatform.net/babylon.js") ? "babylon.js" : null;
                if (file != null) {
                    try { return new WebResourceResponse(file.endsWith(".js") ? "application/javascript" : "text/html","UTF-8",getAssets().open(file)); }
                    catch (java.io.IOException ignored) {}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",java.util.Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));
            }
        });
        web.loadUrl(GAME);
    }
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
    @Override protected void onPause() { if(web!=null){web.onPause();web.pauseTimers();} super.onPause(); }
    @Override protected void onResume() { super.onResume(); if(web!=null){web.resumeTimers();web.onResume();} }
    @Override protected void onDestroy() { if(web!=null){web.removeJavascriptInterface("EFGUpdate");web.destroy();web=null;} if(updater!=null)updater.close(); super.onDestroy(); }
}
