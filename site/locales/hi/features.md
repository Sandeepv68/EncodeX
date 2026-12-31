# EncodeX क्या-क्या कर सकता है?

EncodeX आपके कंप्यूटर के लिए एक मुफ़्त ऐप है जो रोज़मर्रा की फ़ाइल समस्याएँ कुछ ही क्लिक में हल कर देता है:

- **वीडियो का फ़ॉर्मैट बदलना** ताकि वो किसी भी डिवाइस पर चले
- **वीडियो से ऑडियो निकालना** और MP3 में सेव करना
- **वीडियो ट्रिम करना** सिर्फ़ ज़रूरी हिस्सा रखकर
- **फ़ोटो छोटी करना** ताकि भेजना और अपलोड करना आसान हो

यह Windows, Mac और Linux पर चलता है, पूरी तरह मुफ़्त है, और इसका इंटरफ़ेस 56 लोकेल में उपलब्ध है।

---

## 1.0.0-beta.13 में नया

- **विज़ुअल वर्कफ़्लो** — Automations फ़ीचर अब एक pipeline editor है: nodes को canvas पर खींचें, जोड़ें, और पूरे graph को एक ही job की तरह run करें, हर node का progress दिखते हुए। Remux, Demux, काटना, ट्रांसकोड और ऑडियो निकालना भी अब nodes के रूप में उपलब्ध हैं।
- **एक ही analytics backend** — Sentry और Aptabase इंटीग्रेशन हटा दिए गए हैं। Error reports, feature flags, AI observability और application logs अब सब PostHog से चलते हैं, और Logs page को full-text search, audit panel और OpenTelemetry export मिल गया है।
- **ज़्यादा मित्रवत डैशबोर्ड** — credit-card *getting started* bubbles नए उपयोगकर्ताओं को मुख्य टूल्स से गुज़राते हैं, और एक rotating welcome greeting पाँच में से किसी एक random locale में आपका स्वागत करती है, फिर आपकी भाषा में ठहर जाती है।
- **छोटा पॉलिश** — in-app shortcuts dialog (`Ctrl+/`) अब हर section के लिए एक icon दिखाता है।

## 1.0.0-beta.12 में नया

- **सभी कामों के लिए एक आउटपुट फ़ोल्डर** — सेटिंग्स → सामान्य में चुनें कि EncodeX कन्वर्ट किए गए वीडियो, निकाला गया ऑडियो, कंप्रेस की गई इमेज, remux की गई फ़ाइलें और बैच के नतीजे कहाँ सेव करे। Windows और Linux पर डिफ़ॉल्ट `Videos\EncodeX` है और macOS पर `Movies/EncodeX`।
- **कोई अतिरिक्त सेटअप नहीं** — EncodeX पाथ का सुझाव देता है और सेटिंग सेव करने या जॉब चलाने पर फ़ोल्डर बना देता है। आप किसी भी जॉब के लिए अलग जगह चुन सकते हैं।

## 1.0.0-beta.10 में नया

- **अपडेटर फ़िक्स** — डाउनलोड से पहले अपडेट कैश डायरेक्टरी अब बनाई जाती है, जिससे Windows पर अपडेट `ENOENT` से विफल नहीं होते।

## 1.0.0-beta.9 में नया

- **PostHog rollout** — privacy-aware product events, pageviews, exceptions और logs अब consent-gated analytics pipeline से चलते हैं।
- **केवल-production portal** — dashboards, insights, cohorts, replays, survey targeting और log alerts production तक filtered हैं और test accounts को exclude करते हैं।

## 1.0.0-beta.8 में नया

- **अपडेटर फ़िक्स** — उपलब्ध अपडेट अब renderer को भेजा जाता है, जिससे **अपडेट जाँचें** "अपडेट जाँच रहा है" पर नहीं अटकता।

## 1.0.0-beta.7 में नया

- **डायलॉग पॉलिश** — मोडल का क्लोज़ बटन अब हेडर के अंत में है, और हेडर/फ़ुटर की विभाजक रेखाएँ थीम के अनुसार हल्का रंग इस्तेमाल करती हैं।

## 1.0.0-beta.6 में नया

- **Copilot refresh** — नए रूप में डिज़ाइन की गई conversation UI, saved chats, local Ollama provider, model discovery और retry handling, साथ ही transcription, summarization, chapters, translation और find-similar ऑपरेशन।
- **MCP 2.x Apps** — React MCP App views जो EncodeX और तीसरे पक्ष के hosts के अंदर render होती हैं, inline Copilot dashboards, एक standalone loopback HTTP transport, और host verification प्रक्रिया।
- **Remux, Demux और Video Filters** — समर्पित lossless workflows और curated filter chains, ऐप, CLI और MCP surfaces में उपलब्ध।
- **Queue और notifications** — समर्पित mux queue, per-tab condense, tabular job details, अलग होने वाली Logs page, और background job परिणामों के लिए opt-in desktop notifications।
- **Security और docs** — pinned actions, blocking audit/IPC/fuzz gates, और canonical URLs के साथ docs, wiki और website की synchronized refresh।

## वीडियो और ऑडियो का फ़ॉर्मैट बदलें

<ThemeImage light="/images/convert.webp" dark="/images/convert_dark.webp" alt="मीडिया कन्वर्ज़न" />

**समस्या:** किसी ने वीडियो भेजा, पर फ़ोन, TV या एडिटर उसे खोल नहीं रहा।

**समाधान:** फ़ाइल EncodeX में खींचकर डालें, चुनें कहाँ देखना है (या बस MP4 चुनें — सबसे सुरक्षित विकल्प), और Convert दबाएँ। बस हो गया।

लगभग हर वीडियो और ऑडियो फ़ॉर्मैट के बीच बदलाव किया जा सकता है: MP4, MKV, AVI, MOV, WebM, MP3, WAV, FLAC और दर्जनों और। समझ नहीं आ रहा क्या चुनें? डिफ़ॉल्ट सेटिंग्स ही सबसे अच्छी शुरुआत हैं।

## एक प्रोफ़ाइल चुनें और बस हो गया

सेटिंग्स के साथ छेड़छाड़ करने का मन नहीं है? EncodeX में 115 तैयार रूपांतरण प्रोफ़ाइल हैं — हर एक किसी ख़ास काम के लिए एक प्रीसेट। YouTube के लिए 1080p में वीडियो एक्सपोर्ट करना है? उसके लिए प्रोफ़ाइल है। Instagram Reel सही फ़ॉर्मैट में चाहिए? एक क्लिक दूर। वीडियो एडिटर के लिए ProRes? कवर है।

प्रोफ़ाइल 8 श्रेणियों में व्यवस्थित हैं: Web और Social (YouTube, Instagram, TikTok, Facebook, X), Devices (iPhone, iPad, Apple TV, Android, गेमिंग कंसोल), Video, Professional (ProRes, DNxHR, CineForm और अन्य), Streaming (HLS, DASH), Audio, Images और Advanced। कोई एक चुनें, और सही सेटिंग्स अपने आप भर जाएँगी — Codec, Bitrate, Quality, Resolution और बहुत कुछ। प्रोफ़ाइल लागू करने के बाद भी कुछ भी बदल सकते हैं।

अगर आप बार-बार एक ही कस्टम सेटिंग्स इस्तेमाल करते हैं, तो उन्हें अपनी प्रोफ़ाइल के रूप में सेव कर लें। कस्टम प्रोफ़ाइल बना, बदल और हटा सकते हैं, और EncodeX जल्दी एक्सेस के लिए हाल ही में इस्तेमाल की गई 5 प्रोफ़ाइल याद रखता है।

## वीडियो से सिर्फ़ ऑडियो निकालें

<ThemeImage light="/images/extract_audio.webp" dark="/images/extract_audio_dark.webp" alt="ऑडियो एक्सट्रैक्शन" />

कोई क्लास, पॉडकास्ट, इंटरव्यू या कॉन्सर्ट वीडियो में मिला — पर आपको सिर्फ़ आवाज़ चाहिए? वीडियो डालें, MP3 चुनें (या कोई और ऑडियो फ़ॉर्मैट), और एक म्यूज़िक फ़ाइल पाएँ जो कहीं भी सुन सकें।

अगर वीडियो में कई ऑडियो ट्रैक हैं (जैसे अलग-अलग भाषाएँ), तो चुन सकते हैं कौन सी रखनी है। इनपुट चुनते ही फ़ॉर्म के बगल में एक `MediaPlayer` preview खुल जाता है, ताकि चुनते समय क्लिप देख सकें।

## वीडियो ट्रिम करें

<ThemeImage light="/images/cut_video.webp" dark="/images/cut_video_dark.webp" alt="वीडियो ट्रिमिंग" />

बोरिंग हिस्से हटाएँ। EncodeX वीडियो के नीचे टाइमलाइन दिखाता है: दो स्लाइडर घुमाकर बताएँ कहाँ से कहाँ तक रखना है, प्रीव्यू देखें और सेव करें।

टाइमलाइन को ज़ूम करके सेकंड के हिस्सों तक सटीक काम किया जा सकता है — थंबनेल और साउंड वेव से सही पल तुरंत मिल जाता है।

## फ़ोटो छोटी करें

<ThemeImage light="/images/image_compress.webp" dark="/images/image_compress_dark.webp" alt="इमेज कंप्रेशन" />

बड़ी फ़ोटो बढ़िया होती हैं... जब तक उन्हें भेजना न पड़े। EncodeX उन्हें इतना छोटा कर देता है कि वो जल्दी अपलोड हों — सेव करने से पहले लाइव प्रीव्यू देखकर।

आम फ़ॉर्मैट सपोर्टेड हैं: JPG, PNG, WebP, GIF, BMP, TIFF और भी। हर फ़ोटो की छिपी जानकारी (कैमरा सेटिंग्स, तारीख़ वग़ैरह) भी देख सकते हैं।

## वीडियो घुमाएँ और तिरछी क्लिप सही करें

<ThemeImage light="/images/convert.webp" dark="/images/convert_dark.webp" alt="रोटेशन और मिरर" />

फ़ोन को गलत दिशा में पकड़कर वीडियो बनाया? EncodeX किसी भी वीडियो या फ़ोटो को 90°, 180° या 270° दक्षिणावर्त घुमा सकता है और उसे क्षैतिज या लंबवत मिरर कर सकता है — तिरछी क्लिप, उल्टी सेल्फ़ी या लैंडस्केप में देखने लायक पोर्ट्रेट वीडियो एक क्लिक में ठीक हो जाते हैं।

स्ट्रीम-कॉपी मोड में, MP4, MOV या MKV फ़ाइलों के लिए रोटेशन लॉसलेस मेटाडेटा के रूप में सेव होता है — न री-एनकोडिंग, न गुणवत्ता में कमी। बाक़ी सब मामलों में (दूसरे फ़ॉर्मैट, मिरर या सामान्य रूपांतरण) फ्रेम्स दोबारा एनकोड होते हैं। रोटेशन बैच क्यू में भी काम करता है।

## वीडियो फ़िल्टर

घुमाने के अलावा EncodeX में 8 वीडियो फ़िल्टर प्रीसेट हैं: crop, frame rate, deinterlace, denoise, sharpen, color, grayscale और blur। अधिक नियंत्रण के लिए अपनी ख़ुद की फ़िल्टर चेन भी लिख सकते हैं।

## एक साथ कई फ़ाइलें बदलें

<ThemeImage light="/images/batch_process.webp" dark="/images/batch_process_dark.webp" alt="बैच क्यू" />

50 वीडियो हैं? एक-एक करके मत बदलें। सब को क्यू में डालें — EncodeX अपने आप निपटाता जाएगा और हर फ़ाइल का प्रोग्रेस दिखाएगा।

- काम चलते ही नई फ़ाइलें जोड़ सकते हैं
- कभी भी रोकें, चलाएँ या रद्द करें
- लिस्ट को खींचकर क्रम बदलें
- पूरा होने पर बता देता है — या क्यू ख़त्म होने पर कंप्यूटर को बंद, स्लीप या हाइबरनेट कर देता है

## Remux और Demux

दूसरा कंटेनर चाहिए, दूसरी एनकोडिंग नहीं? **Remux** मौजूदा स्ट्रीम को नए कंटेनर में कॉपी करता है (जैसे MP4 से MKV), और सबटाइटल, अतिरिक्त ऑडियो ट्रैक, कवर आर्ट या चैप्टर जोड़ सकता है। **Demux** उलटा करता है: यह फ़ाइल से अलग-अलग वीडियो, ऑडियो या सबटाइटल स्ट्रीम निकालता है, और हर स्ट्रीम के लिए चाहें तो रूपांतरण भी कर सकते हैं।

इनपुट चुनते ही दोनों पेज side-by-side `MediaPlayer` preview खोलते हैं — खींचने और resize करने के handles, close/show टॉगल, और header layout reset के साथ।

## विज़ुअल पाइपलाइन बनाएँ

कुछ काम एक से अधिक चरणों के होते हैं: ऑडियो निकालें, कोई हिस्सा काटें, फिर web के लिए दोबारा encode करें। **Workflows** पेज इसे graph की तरह बनाने देता है — input node, ज़रूरी operations और output node को canvas पर खींचें, जोड़ें, और हर चरण को उन्हीं controls से configure करें जो आप अलग-अलग pages पर जानते हैं।

- **आठ node types** — input, transcode, audio extract, cut, remux, demux, image compress, output
- **हर चरण के settings** — हर node अपने पेज के विकल्प दिखाता है, transcode के लिए conversion profile और remux/demux के लिए stream picker समेत
- **लाइव run console** — validation issues, per-node progress, run history, और कभी भी cancel या दोबारा चलाने की सुविधा
- **सेव की गई definitions** — अपनी pipelines एक library में रखें, जिसे आप duplicate, delete, import और portable JSON के रूप में export कर सकते हैं

## Copilot से पूछें

बिल्ट-इन **Copilot** पेज सादी भाषा में दिए अनुरोध को EncodeX जॉब में बदल देता है। यह कन्वर्ट, remux, demux, ऑडियो निकालना, इमेज कंप्रेस करना और वीडियो काटना क़तार में लगा सकता है, और मीडिया का विश्लेषण, सारांश या अनुवाद भी कर सकता है। डिफ़ॉल्ट रूप से यह बिल्ट-इन rules router से ऑफ़लाइन काम करता है। आप चाहें तो OpenAI, Anthropic, Gemini या लोकल मॉडल जोड़ सकते हैं।

## AI असिस्टेंट को ड्राइव करने दें

EncodeX में एक बिल्ट-इन **MCP सर्वर** शामिल है — खुला [Model Context Protocol](https://modelcontextprotocol.io) मानक जो AI असिस्टेंट को आपके ऐप्स इस्तेमाल करने देता है। Claude Desktop, Claude Code, Cursor, VS Code या किसी भी MCP-compatible client को कनेक्ट करें, फिर सीधी भाषा में पूछें: कोई फ़ाइल कन्वर्ट करें, ऑडियो निकालें, फ़ोटो के फ़ोल्डर को कंप्रेस करें या बैच job की जाँच करें।

कनेक्ट करने के दो तरीके हैं:

- **स्टैंडअलोन stdio सर्वर** — `encodex --mcp` (या `node dist/mcp/index.js`) चलाएँ। उन desktop AI ऐप्स के लिए आदर्श जो सर्वर को ऑन-डिमांड launch करते हैं।
- **Embedded localhost सर्वर** — GUI चलते समय **Settings → MCP Server** में इसे चालू करें, फिर clients को `http://127.0.0.1:8765/mcp` पर point करें। यह mode मूल कोर के ऊपर live queue, preview, timeline, system और update tools जोड़ता है।

स्टैंडअलोन सर्वर **36 tools** expose करता है और embedded सर्वर **42** (वही 36 + 6 GUI tools)। दोनों में **3 resources** (profiles, capabilities, codecs) और **4 prompt templates** (convert video, extract audio, compress image, batch convert) expose करता है। Conversions async रूप से चलती हैं, इसलिए असिस्टेंट एक लंबा job शुरू कर सकता है और बाद में उसकी जाँच कर सकता है।

### डिज़ाइन से प्राइवेट और सुरक्षित

- Embedded सर्वर सिर्फ़ `127.0.0.1` पर binds होता है — यह दूसरे कंप्यूटरों से कभी नहीं पहुँचा जा सकता।
- Cross-origin requests अस्वीकार होती हैं, जब तक वे local ऐप से नहीं आतीं।
- एक optional access token हर request के authenticate होने की आवश्यकता कर सकता है।
- आपका मीडिया कभी कहीं अपलोड नहीं होता; सब कुछ आपके अपने कंप्यूटर पर चलता है।

[MCP सर्वर दस्तावेज़ पढ़ें →](/hi/docs/cli#mcp-server-mode)

## किसी भी फ़ाइल के अंदर झाँकें

<ThemeImage light="/images/media_info.webp" dark="/images/media_info_dark.webp" alt="मीडिया जानकारी" />

फ़ाइल के बारे में जानने का मन कर रहा है? EncodeX आसान भाषा में बता देगा: अवधि, रेज़ोल्यूशन (जैसे 1080p), साइज़, फ़्रेम प्रति सेकंड, ऑडियो चैनल और बहुत कुछ। फ़ाइल न चले और वजह जाननी हो तो बेहद काम आता है।

## बिना मेहनत की रफ़्तार

समर्थित GPU वाले कंप्यूटरों पर EncodeX उपलब्ध हार्डवेयर एनकोडर पहचानता है (NVIDIA NVENC, Intel Quick Sync, AMD AMF, Linux VAAPI या Apple VideoToolbox) और वीडियो के लिए उनका इस्तेमाल करता है। कुछ सेट नहीं करना पड़ता। हार्डवेयर एनकोडिंग सिर्फ़ वीडियो के लिए है; सिर्फ़ ऑडियो रूपांतरण सॉफ़्टवेयर में चलते हैं।

## अपने हिसाब से

- **लाइट या डार्क मोड** — सिस्टम के साथ चलता है या हाथ से बदलें
- **56 लोकेल** — हिंदी, स्पेनिश, चीनी, जापानी, अरबी और हिब्रू (दाएँ-से-बाएँ इंटरफ़ेस समेत)
- **कीबोर्ड शॉर्टकट** — जो बिना माउस के काम करना पसंद करते हैं, `Ctrl+/` पर section-wise चीट-शीट मिलती है
- **अपडेट की जानकारी** — EncodeX GitHub Releases देखता है और नए वर्ज़न की ख़बर देता है। आप तय करते हैं कि डाउनलोड और इंस्टॉल करना है, या अगले रीस्टार्ट पर इंस्टॉल करना है। अपडेट अपने आप इंस्टॉल नहीं होते।

## शुरू से ही प्राइवेट

आपकी फ़ाइलें आपके अपने कंप्यूटर पर रहती हैं और कभी बाहर नहीं जातीं। न अकाउंट, न अपलोड। Error reporting और usage analytics डिफ़ॉल्ट रूप से चालू रहते हैं, और इन्हें Settings में बंद किया जा सकता है।

इनके पीछे अब सिर्फ़ PostHog है — पुराने Sentry और Aptabase इंटीग्रेशन हटा दिए गए हैं। 15 groups में 138 product events record होते हैं, और उनमें media content, file names, paths या sizes कभी नहीं होते।

---

## जानने वालों के लिए: अंदर की कहानी

EncodeX [FFmpeg](https://ffmpeg.org) पर चलता है — वही परखा हुआ इंजन जो कई मशहूर ऐप्स के पीछे है — ऊपर से एक दोस्ताना इंटरफ़ेस में लिपटा हुआ। टेक्निकल डिटेल पसंद है तो:

- NVIDIA NVENC, Intel QSV, AMD AMF, VAAPI, Apple VideoToolbox और Media Foundation हार्डवेयर एक्सेलेरेशन
- ऑटोमेशन के लिए कमांड लाइन इंटरफ़ेस
- बिना री-एनकोडिंग कंटेनर बदलने के लिए लॉसलेस स्ट्रीम कॉपी

डेवेलपर [टेक्निकल दस्तावेज़](/hi/docs/architecture) देख सकते हैं या [GitHub](https://github.com/Sandeepv68/EncodeX) पर सोर्स कोड पढ़ सकते हैं।

<RelatedConversions slug="features" />
