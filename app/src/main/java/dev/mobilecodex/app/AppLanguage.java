package dev.mobilecodex.app;

import android.content.Context;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;
import java.util.*;
import dev.mobilecodex.app.core.Texts;
import static dev.mobilecodex.app.core.Json.*;

final class AppLanguage {
    private static Map<String, String> english = Map.of(), chinese = Map.of();
    private static Map<String, String> load(Context context, String asset) {
        try (var stream = context.getAssets().open(asset)) {
            var bytes = new java.io.ByteArrayOutputStream();
            byte[] buffer = new byte[8192]; int count;
            while ((count = stream.read(buffer)) != -1) bytes.write(buffer, 0, count);
            JSONObject json = new JSONObject(bytes.toString(StandardCharsets.UTF_8.name()));
            var values = new HashMap<String, String>();
            for (var keys = json.keys(); keys.hasNext();) { String key = keys.next(); values.put(key, json.getString(key)); }
            return Map.copyOf(values);
        } catch (Exception failure) {
            android.util.Log.e("AppLanguage", "Unable to load " + asset, failure);
            return Map.of();
        }
    }
    static void initialize(Context context) {
        english = load(context, "translations-en.json");
        chinese = load(context, "translations-zh-CN.json");
        configure(context);
    }
    static String choice(Context context) { return context.getSharedPreferences("appearance", 0).getString("language", "system"); }
    static Locale locale(Context context) {
        String choice = choice(context);
        return choice.equals("system") ? context.getResources().getConfiguration().getLocales().get(0) : Locale.forLanguageTag(choice);
    }
    static String language(Context context) {
        String language = locale(context).getLanguage();
        return language.equals("ko") ? "ko" : language.equals("zh") ? "zh-CN" : "en";
    }
    static void configure(Context context) { Texts.configure(language(context), english, chinese); }
    static JSONObject snapshot(Context context) { return obj("choice", choice(context), "systemLanguage", context.getResources().getConfiguration().getLocales().get(0).toLanguageTag()); }
    @android.annotation.SuppressLint("ApplySharedPref")
    static void set(Context context, String value) throws java.io.IOException {
        if (!Set.of("system", "en", "ko", "zh-CN").contains(value)) throw new IllegalArgumentException("Unsupported language");
        if (!context.getSharedPreferences("appearance", 0).edit().putString("language", value).commit()) throw new java.io.IOException("Unable to save language setting");
        configure(context);
        UsageWidgetProvider.updateAll(context);
    }
}
