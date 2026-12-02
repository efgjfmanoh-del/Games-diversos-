package br.com.efg.cawboycity;
import android.app.*;
import android.content.*;
import android.os.*;
import android.content.pm.ServiceInfo;

public final class AdvanceService extends Service {
    private static final String CHANNEL="city-calendar";
    private static final int ID=301;
    static volatile boolean cancelled=false;
    private static volatile AdvanceService active;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private String city="Cowboy City";
    private int percent=0;
    @Override public void onCreate(){super.onCreate();active=this;
        if(Build.VERSION.SDK_INT>=26)getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CHANNEL,"Simulação da cidade",NotificationManager.IMPORTANCE_LOW));
    }
    @Override public int onStartCommand(Intent intent,int flags,int startId){
        if(intent!=null&&"cancel".equals(intent.getAction())){cancelled=true;return START_NOT_STICKY;}
        String name=intent==null?null:intent.getStringExtra("city");if(name!=null)city=name;
        try{if(Build.VERSION.SDK_INT>=34)startForeground(ID,notification(),ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);else startForeground(ID,notification());}
        catch(RuntimeException e){stopSelf();return START_NOT_STICKY;}
        return START_NOT_STICKY;
    }
    private Notification notification(){
        Intent open=new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent launch=PendingIntent.getActivity(this,1,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent stop=PendingIntent.getService(this,2,new Intent(this,AdvanceService.class).setAction("cancel"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
        return b.setSmallIcon(R.drawable.ic_cawboy).setContentTitle(city+" · calendário").setContentText("Simulação em andamento: "+percent+"%").setProgress(100,percent,false).setContentIntent(launch).setOngoing(true).setOnlyAlertOnce(true).addAction(android.R.drawable.ic_menu_close_clear_cancel,"Parar",stop).build();
    }
    static void report(int progress){AdvanceService service=active;if(service!=null)service.handler.post(()->{if(active!=service)return;service.percent=progress;try{service.getSystemService(NotificationManager.class).notify(ID,service.notification());}catch(RuntimeException ignored){}});}
    @Override public void onDestroy(){if(active==this)active=null;handler.removeCallbacksAndMessages(null);stopForeground(true);super.onDestroy();}
    @Override public IBinder onBind(Intent intent){return null;}
}
