use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct TajweedSpan {
    pub start: usize,
    pub end: usize,
    pub rule: String,
}

#[derive(Debug, Clone)]
pub struct ParsedTajweedAyah {
    pub text_arabic: String,
    pub text_arabic_plain: String,
    pub tajweed_spans: Vec<TajweedSpan>,
    pub transliteration_id: String,
}

/// Map Al-Quran Cloud tajweed marker codes to Tadzkira frontend span rules.
pub fn map_tajweed_code(code: char) -> Option<&'static str> {
    match code {
        'g' => Some("ghunnah"),
        'f' | 'c' | 'a' | 'd' | 'w' => Some("ikhfa"),
        'i' => Some("iqlab"),
        'q' => Some("qalqalah"),
        'n' | 'p' | 'm' | 'o' => Some("mad"),
        'h' | 's' | 'l' | 'u' => Some("silent"),
        _ => None,
    }
}

/// Parse Al-Quran Cloud `[code[:id][text]` markup into clean Arabic text and UTF-16 Tajweed spans.
pub fn parse_tajweed_markup(raw: &str) -> ParsedTajweedAyah {
    let bytes = raw.as_bytes();
    let mut idx = 0;
    let mut utf16_len = 0usize;
    let mut text_arabic = String::with_capacity(raw.len());
    let mut stack: Vec<(Option<&'static str>, usize)> = Vec::new();
    let mut spans: Vec<TajweedSpan> = Vec::new();

    while idx < bytes.len() {
        if bytes[idx] == b'[' {
            if let Some((code_char, after_open)) = try_parse_marker_open(bytes, idx) {
                stack.push((map_tajweed_code(code_char), utf16_len));
                idx = after_open;
                continue;
            }
        }

        if bytes[idx] == b']' {
            if let Some((rule_opt, start_utf16)) = stack.pop() {
                if let Some(rule) = rule_opt {
                    if utf16_len > start_utf16 {
                        spans.push(TajweedSpan {
                            start: start_utf16,
                            end: utf16_len,
                            rule: rule.to_string(),
                        });
                    }
                }
                idx += 1;
                continue;
            }
        }

        let ch = raw[idx..]
            .chars()
            .next()
            .expect("idx always points to a valid UTF-8 boundary");
        text_arabic.push(ch);
        utf16_len += ch.len_utf16();
        idx += ch.len_utf8();
    }

    spans.sort_by_key(|s| (s.start, s.end));
    let mut deduped = Vec::with_capacity(spans.len());
    let mut prev_end = 0usize;
    for span in spans {
        if span.start >= prev_end && span.end <= utf16_len {
            prev_end = span.end;
            deduped.push(span);
        }
    }

    let text_arabic_plain = strip_arabic_diacritics(&text_arabic);
    let transliteration_id = transliterate_arabic_to_latin(&text_arabic);

    ParsedTajweedAyah {
        text_arabic,
        text_arabic_plain,
        tajweed_spans: deduped,
        transliteration_id,
    }
}

fn try_parse_marker_open(bytes: &[u8], idx: usize) -> Option<(char, usize)> {
    let code_byte = *bytes.get(idx + 1)?;
    if !code_byte.is_ascii_lowercase() {
        return None;
    }

    let mut probe = idx + 2;
    if bytes.get(probe) == Some(&b':') {
        probe += 1;
        let digits_start = probe;
        while probe < bytes.len() && bytes[probe].is_ascii_digit() {
            probe += 1;
        }
        if probe == digits_start {
            return None;
        }
    }

    if bytes.get(probe) == Some(&b'[') {
        Some((code_byte as char, probe + 1))
    } else {
        None
    }
}

/// Remove harakat, tatweel, and Quranic annotation marks while normalizing common letter forms.
pub fn strip_arabic_diacritics(arabic: &str) -> String {
    let mut out = String::with_capacity(arabic.len());
    for ch in arabic.chars() {
        if matches!(
            ch,
            '\u{0610}'..='\u{061A}'
                | '\u{0640}'
                | '\u{064B}'..='\u{065F}'
                | '\u{0670}'
                | '\u{06D6}'..='\u{06ED}'
        ) {
            continue;
        }
        let normalized = match ch {
            'ٱ' | 'أ' | 'إ' | 'آ' => 'ا',
            'ؤ' => 'و',
            'ئ' => 'ي',
            'ة' => 'ه',
            'ى' => 'ي',
            other => other,
        };
        out.push(normalized);
    }
    out
}

/// Deterministic Indonesian Latin transliteration fallback for Arabic texts.
pub fn transliterate_arabic_to_latin(arabic: &str) -> String {
    let mut out = String::with_capacity(arabic.len() * 2);
    let mut last_was_space = true;

    for ch in arabic.chars() {
        if ch.is_whitespace() {
            if !last_was_space {
                out.push(' ');
                last_was_space = true;
            }
            continue;
        }

        let mapped: Option<&str> = match ch {
            'ا' | 'أ' | 'إ' | 'ٱ' | 'ى' => Some(""),
            'آ' => Some("a"),
            'ب' => Some("b"),
            'ت' => Some("t"),
            'ث' => Some("ts"),
            'ج' => Some("j"),
            'ح' => Some("h"),
            'خ' => Some("kh"),
            'د' => Some("d"),
            'ذ' => Some("dz"),
            'ر' => Some("r"),
            'ز' => Some("z"),
            'س' => Some("s"),
            'ش' => Some("sy"),
            'ص' => Some("sh"),
            'ض' => Some("dh"),
            'ط' => Some("th"),
            'ظ' => Some("zh"),
            'ع' => Some("'"),
            'غ' => Some("gh"),
            'ف' => Some("f"),
            'ق' => Some("q"),
            'ك' => Some("k"),
            'ل' => Some("l"),
            'م' => Some("m"),
            'ن' => Some("n"),
            'ه' => Some("h"),
            'ة' => Some("h"),
            'و' | 'ؤ' => Some("w"),
            'ي' | 'ئ' => Some("y"),
            'ء' => Some("'"),
            '\u{064E}' | '\u{0670}' => Some("a"),
            '\u{0650}' => Some("i"),
            '\u{064F}' => Some("u"),
            '\u{064B}' => Some("an"),
            '\u{064D}' => Some("in"),
            '\u{064C}' => Some("un"),
            '\u{0651}' | '\u{0652}' | '\u{0640}' => None,
            '\u{0610}'..='\u{061A}'
            | '\u{0653}'..='\u{065F}'
            | '\u{06D6}'..='\u{06ED}' => None,
            _ => None,
        };

        if let Some(fragment) = mapped {
            if !fragment.is_empty() {
                out.push_str(fragment);
                last_was_space = false;
            }
        }
    }

    out.trim().to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_al_fatihah_tajweed_into_non_overlapping_utf16_spans() {
        let sample = "بِسْمِ [h:1[ٱ]للَّهِ [h:2[ٱ][l[ل]رَّحْمَ[n[ـٰ]نِ [h:3[ٱ][l[ل]رَّحِ[p[يم]ِ";
        let parsed = parse_tajweed_markup(sample);

        assert!(!parsed.text_arabic.contains('['));
        assert!(!parsed.text_arabic.contains(']'));

        let utf16_total = parsed.text_arabic.encode_utf16().count();
        let mut prev_end = 0usize;
        for span in &parsed.tajweed_spans {
            assert!(span.start < span.end);
            assert!(span.start >= prev_end);
            assert!(span.end <= utf16_total);
            prev_end = span.end;
        }

        assert!(parsed.tajweed_spans.iter().any(|s| s.rule == "silent"));
        assert!(parsed.tajweed_spans.iter().any(|s| s.rule == "mad"));
        assert!(!parsed.text_arabic_plain.is_empty());
        assert!(!parsed.transliteration_id.is_empty());
    }
}
