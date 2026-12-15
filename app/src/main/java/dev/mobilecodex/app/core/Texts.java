package dev.mobilecodex.app.core;

import java.util.Map;

/** Explicit UI translations only; never apply this to file or model content. */
public final class Texts {
    private record Catalog(boolean korean, Map<String, String> translated, Map<String, String> source) {}
    private static volatile Catalog catalog = new Catalog(true, Map.of(), Map.of());
    private Texts() {}
    public static void configure(boolean korean, Map<String, String> english) {
        configure(korean ? "ko" : "en", english, Map.of());
    }
    public static void configure(String language, Map<String, String> english, Map<String, String> chinese) {
        var reverse = new java.util.HashMap<String, String>();
        english.forEach((key, value) -> reverse.putIfAbsent(value, key));
        chinese.forEach((key, value) -> reverse.putIfAbsent(value, key));
        var translated = new java.util.HashMap<>(english);
        if (language.equals("zh-CN")) translated.putAll(chinese);
        catalog = new Catalog(language.equals("ko"), Map.copyOf(translated), Map.copyOf(reverse));
    }
    public static String t(String text) {
        if (text == null) return null;
        Catalog c = catalog;
        String source = c.source.getOrDefault(text, text);
        return c.korean ? source : c.translated.getOrDefault(source, text);
    }
}
