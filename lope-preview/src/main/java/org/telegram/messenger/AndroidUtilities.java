package org.telegram.messenger;
public class AndroidUtilities {
 public static android.content.res.Resources resources;
 public static String readRes(int id) {
  try (java.io.InputStream in=resources.openRawResource(id); java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream()) {
   byte[] buf=new byte[4096]; int n; while((n=in.read(buf))!=-1)out.write(buf,0,n);
   return out.toString("UTF-8");
  } catch(java.io.IOException e) {throw new IllegalStateException(e);}
 }
}
