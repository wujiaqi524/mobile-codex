package dev.mobilecodex.app;

import android.app.Application;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.annotation.Config;
import dev.mobilecodex.app.core.Texts;
import static org.junit.Assert.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=29, application=Application.class, qualifiers="en")
public class AppLanguageTest {
    @After public void cleanup(){Texts.configure(true,java.util.Map.of());}
    @Test public void deviceDefaultAndExplicitChoiceAreAppliedAndPersisted()throws Exception{
        var context=RuntimeEnvironment.getApplication();AppLanguage.initialize(context);
        assertEquals("Settings",Texts.t("설정"));AppLanguage.set(context,"ko");assertEquals("설정",Texts.t("설정"));
        AppLanguage.initialize(context);assertEquals("ko",AppLanguage.choice(context));
        AppLanguage.set(context,"en");assertEquals("Settings",Texts.t("설정"));assertEquals("user content",Texts.t("user content"));
        assertThrows(IllegalArgumentException.class,()->AppLanguage.set(context,"unsupported"));
    }
    @Test public void chineseChoiceTranslatesNativeUiAndKeepsUnknownContent() throws Exception {
        var context = RuntimeEnvironment.getApplication(); AppLanguage.initialize(context);
        AppLanguage.set(context, "zh-CN");
        assertEquals("设置", Texts.t("설정"));
        assertEquals("设置", Texts.t("Settings"));
        assertEquals("请先停止当前任务。", Texts.t("Stop the current task first."));
        assertEquals("文件名.txt / model-id / const x = 1", Texts.t("文件名.txt / model-id / const x = 1"));
        AppLanguage.initialize(context); assertEquals("zh-CN", AppLanguage.choice(context));
        AppLanguage.set(context, "en"); assertEquals("Settings", Texts.t("设置"));
        AppLanguage.set(context, "ko"); assertEquals("설정", Texts.t("设置"));
    }
    @Test @Config(qualifiers="zh-rCN") public void chineseSystemLocaleAndResources() throws Exception {
        var context = RuntimeEnvironment.getApplication(); AppLanguage.initialize(context);
        AppLanguage.set(context, "system");
        assertEquals("zh-CN", AppLanguage.language(context));
        assertEquals("设置", Texts.t("설정"));
        assertTrue(context.getString(R.string.phone_use_label).contains("手机控制"));
    }
    @Test public void chineseWebCatalogIsServedByPackagedAssetRoute() {
        var assets = RuntimeEnvironment.getApplication().getAssets();
        assertEquals(200, MainActivity.packagedUiResponse(assets, android.net.Uri.parse("https://appassets.androidplatform.net/translations-zh-CN.js")).getStatusCode());
        assertEquals(403, MainActivity.packagedUiResponse(assets, android.net.Uri.parse("https://other.example/translations-zh-CN.js")).getStatusCode());
    }
}
