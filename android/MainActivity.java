package br.guide.pokopia;
import android.app.Activity;
import android.os.*;
import android.net.Uri;
import android.content.*;
import android.view.Gravity;
import android.widget.*;
import androidx.browser.customtabs.*;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;
public final class MainActivity extends Activity {
 private static final Uri HOME=Uri.parse("https://pokopia-guide-one.vercel.app/");
 private boolean bound,opened;
 private final Handler handler=new Handler(Looper.getMainLooper());
 private final CustomTabsServiceConnection connection=new CustomTabsServiceConnection(){
   public void onCustomTabsServiceConnected(ComponentName name,CustomTabsClient client){
     if(opened || isFinishing() || isDestroyed())return;
     try{
       client.warmup(0);
       CustomTabsSession session=client.newSession(new CustomTabsCallback(){});
       if(session!=null){
         new TrustedWebActivityIntentBuilder(HOME).build(session).launchTrustedWebActivity(MainActivity.this);
         opened=true;finish();return;
       }
     }catch(RuntimeException ignored){}
     browser();
   }
   public void onServiceDisconnected(ComponentName name){browser();}
 };
 public void onCreate(Bundle state){
   super.onCreate(state);
   TextView label=new TextView(this);
   label.setText("Opening Pokopia Guide…");label.setTextSize(20);label.setGravity(Gravity.CENTER);
   label.setTextColor(0xff107269);setContentView(label);
   try{
     String target=CustomTabsClient.getPackageName(this,null);
     if(target!=null)bound=CustomTabsClient.bindCustomTabsService(this,target,connection);
   }catch(RuntimeException ignored){}
   if(bound)handler.postDelayed(this::browser,3000);else browser();
 }
 private void browser(){
   if(opened||isFinishing()||isDestroyed())return;
   opened=true;
   try{startActivity(new Intent(Intent.ACTION_VIEW,HOME));finish();}
   catch(ActivityNotFoundException e){TextView t=new TextView(this);t.setGravity(Gravity.CENTER);t.setText("Install a web browser to open Pokopia Guide.");setContentView(t);}
 }
 protected void onDestroy(){
   handler.removeCallbacksAndMessages(null);
   if(bound)unbindService(connection);
   super.onDestroy();
 }
}
