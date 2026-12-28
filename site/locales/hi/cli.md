---
title: "EncodeX CLI – FFmpeg कमांड लाइन, सरल की गई | EncodeX"
description: "EncodeX CLI आपको सरल, पठनीय कमांड के साथ FFmpeg कमांड लाइन की शक्ति देती है। Windows, Mac और Linux पर टर्मिनल से कन्वर्ट करें, कंप्रेस करें, ऑडियो निकालें और बैच-प्रोसेस करें।"
ogImage: "https://encodex.in/images/home_dashboard.webp"
---

# EncodeX CLI

रोज़मर्रा के उपयोगकर्ताओं के लिए काफ़ी सरल। डेवलपर्स के लिए काफ़ी शक्तिशाली। **EncodeX** सिर्फ़ एक GUI नहीं है — वही FFmpeg इंजन **EncodeX CLI** के माध्यम से कमांड लाइन पर उपलब्ध है।

## FFmpeg कमांड लाइन, FFmpeg सिंटैक्स के बिना

FFmpeg की नेटिव कमांड लाइन शक्तिशाली है लेकिन बेहद कठोर मानी जाती है। **EncodeX CLI** इसे सरल, पठनीय कमांड में लपेटती है:

```bash
encodex convert input.mp4 output.avi --video-codec libx265 --audio-codec aac
encodex info input.mp4 --json
encodex compress photo.png -f jpg -q 30
encodex extract-audio input.mp4
encodex batch 'videos/**/*.mov' --concurrency 2 --output-dir converted
```

कोई गूढ़ `-c:v libx264 -crf 23 -preset medium` श्रृंखला नहीं — बस स्पष्ट विकल्प फ़्लैग्स, GUI के समान सेटिंग्स, और साफ़ आउटपुट।

## वही चार कदम

CLI हो या GUI, फ़्लो एक जैसा है — आप लक्ष्य चुनते हैं, EncodeX एन्कोडिंग करता है:

<div class="workflow-steps">
  <div class="wf-step">
    <span class="wf-num">1</span>
    <p class="card-head">ड्रॉप करें</p>
    <p><code>vacation.mkv</code></p>
  </div>
  <div class="wf-step">
    <span class="wf-num">2</span>
    <p class="card-head">चुनें</p>
    <p>📱 iPhone</p>
  </div>
  <div class="wf-step">
    <span class="wf-num">3</span>
    <p class="card-head">कन्वर्ट करें</p>
    <p>✓ MP4 1080p</p>
  </div>
  <div class="wf-step">
    <span class="wf-num">4</span>
    <p class="card-head">हो गया</p>
    <p><code>vacation.mp4</code></p>
  </div>
</div>

टर्मिनल से, वही लक्ष्य एक कमांड दूर है:

```bash
encodex convert vacation.mkv vacation.mp4 --video-codec libx264 --audio-codec aac -s 1920x1080
```

## EncodeX CLI क्यों उपयोग करें?

- **स्क्रिप्ट करें** — स्क्रिप्ट और CI pipelines में कन्वर्ज़न को स्वचालित करें
- **सुसंगत** — GUI के समान FFmpeg इंजन
- **बैच-फ़्रेंडली** — समानांतर कार्य के लिए glob पैटर्न और `--concurrency`
- **पठनीय** — आप बिना मैनुअल के टाइप कर सकते हैं
- **क्रॉस-प्लेटफ़ॉर्म** — Windows, macOS और Linux पर काम करता है

## CLI कमांड

CLI में **8 सबकमांड** होते हैं: <!-- drift: cli-subcommands=8 -->

| कमांड              | क्या करता है                                              |
| ------------------ | --------------------------------------------------------- |
| `encodex convert`  | एक फ़ाइल को दो प्रारूपों के बीच कन्वर्ट करता है           |
| `encodex batch`    | glob पैटर्न के साथ कई फ़ाइलें समानांतर में कन्वर्ट करता है  |
| `encodex compress`  | इमेज फ़ाइल को कंप्रेस करता है                             |
| `encodex extract-audio` | वीडियो से ऑडियो ट्रैक निकालता है                   |
| `encodex remux`    | स्ट्रीम को बिना री-एनकोडिंग के दूसरे कंटेनर में कॉपी करता है |
| `encodex demux`    | हर स्ट्रीम को अलग फ़ाइल में निकालता है                    |
| `encodex info`     | फ़ाइल को प्रोब करता है और इसकी तकनीकी जानकारी प्रिंट करता है |
| `encodex capabilities` | उपलब्ध एन्कोडर और हार्डवेयर एक्सेलेरेशन के तरीक़े सूचीबद्ध करता है |

## CLI प्राप्त करें

CLI **हर EncodeX इंस्टॉल** के साथ आती है — ऐप डाउनलोड करें और आप अपने टर्मिनल से `encodex` कॉल कर सकते हैं। अलग सेटअप की आवश्यकता नहीं।

[EncodeX मुफ़्त में डाउनलोड करें](/hi/download)

## अक्सर पूछे जाने वाले प्रश्न

**CLI का उपयोग करने के लिए क्या मुझे GUI चाहिए?** नहीं — CLI टर्मिनल से चलती है और GUI विंडो की ज़रूरत नहीं होती। यह हर EncodeX इंस्टॉल के साथ बंडल आती है।

**क्या मैं EncodeX CLI को स्क्रिप्ट में इस्तेमाल कर सकता हूँ?** हाँ — यह स्क्रिप्ट और ऑटोमेशन के लिए `--json` आउटपुट और मानक exit codes देती है।

**क्या EncodeX CLI वास्तव में मुफ़्त है?** हाँ — EncodeX हमेशा के लिए मुफ़्त है और ओपन सोर्स (MIT) है।

## शुरू करें

- [EncodeX मुफ़्त में डाउनलोड करें](/hi/download)
- [जानें क्यों EncodeX सबसे आसान FFmpeg GUI है](/hi/ffmpeg-gui)
- [जानें FFmpeg वास्तव में क्या है](/hi/learn/what-is-ffmpeg)
- [सभी कन्वर्ज़न और सुविधाएँ देखें](/hi/features)
