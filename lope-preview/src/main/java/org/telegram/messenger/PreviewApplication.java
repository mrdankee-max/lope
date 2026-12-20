package org.telegram.messenger;
public class PreviewApplication extends android.app.Application {
 @Override public void onCreate() { super.onCreate(); AndroidUtilities.resources=getResources(); }
}
