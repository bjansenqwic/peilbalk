#include "PluginEditor.h"
#include "BinaryData.h"

static void stLog (const juce::String& msg)
{
    const auto out = juce::SystemStats::getEnvironmentVariable ("PEILBALK_SELFTEST", {});
    if (out.isNotEmpty()) juce::File (out).appendText (juce::Time::getCurrentTime().toString (false, true, true, true) + " " + msg + "\n");
}

const juce::StringArray PeilbalkEditor::paramIds { "on", "wow", "flutter", "sat", "hiss", "age", "mix", "out" };

PeilbalkEditor::PeilbalkEditor (PeilbalkProcessor& p) : AudioProcessorEditor (p), proc (p)
{
    using WBC = juce::WebBrowserComponent;
    auto opts = WBC::Options{}
                    .withNativeIntegrationEnabled()
                    .withKeepPageLoadedWhenBrowserIsHidden()
                    .withInitialisationData ("pbPlugin", true)
                    .withInitialisationData ("pbState", proc.getUiState())
                    .withEventListener ("pb", [this] (const juce::var& v) { onWebEvent (v); })
                    .withResourceProvider ([this] (const juce::String& url) { return getResource (url); });
    web = std::make_unique<WBC> (opts);
    addAndMakeVisible (*web);
    for (auto& id : paramIds) proc.apvts.addParameterListener (id, this);

    setResizable (true, true);
    setResizeLimits (720, 420, 2600, 1600);
    setSize (1180, 680);
    web->goToURL (WBC::getResourceProviderRoot());
    stLog ("editor gemaakt, laadt " + WBC::getResourceProviderRoot());
    startTimerHz (30);
}

PeilbalkEditor::~PeilbalkEditor()
{
    stopTimer();
    for (auto& id : paramIds) proc.apvts.removeParameterListener (id, this);
}

void PeilbalkEditor::resized() { if (web) web->setBounds (getLocalBounds()); }

std::optional<juce::WebBrowserComponent::Resource> PeilbalkEditor::getResource (const juce::String& url)
{
    const auto path = url.fromFirstOccurrenceOf (juce::WebBrowserComponent::getResourceProviderRoot(), false, false);
    stLog ("resource gevraagd: " + url);
    if (path.isEmpty() || path == "/" || path.startsWith ("index.html") || path.startsWith ("/index.html"))
    {
        std::vector<std::byte> data ((size_t) BinaryData::index_htmlSize);
        std::memcpy (data.data(), BinaryData::index_html, data.size());
        return juce::WebBrowserComponent::Resource { std::move (data), juce::String ("text/html") };
    }
    return std::nullopt;
}

void PeilbalkEditor::onWebEvent (const juce::var& v)
{
    const auto type = v["type"].toString();
    if (type == "ready") { ready = true; paramsDirty = true; selfTestTicks = 0; stLog ("webinterface klaar"); return; }
    if (type == "state") { proc.setUiState (v["s"].toString()); return; }
    if (type == "diag") { stLog ("staat na eerste audio: " + v["s"].toString()); return; }
    if (type == "set")
    {
        if (auto* prm = proc.apvts.getParameter (v["id"].toString()))
        {
            const float val = (float) v["v"];
            prm->beginChangeGesture();
            prm->setValueNotifyingHost (prm->convertTo0to1 (val));
            prm->endChangeGesture();
        }
    }
}

void PeilbalkEditor::parameterChanged (const juce::String&, float) { paramsDirty = true; }

void PeilbalkEditor::sendParams()
{
    auto* o = new juce::DynamicObject();
    for (auto& id : paramIds) o->setProperty (id, proc.apvts.getRawParameterValue (id)->load());
    web->emitEventIfBrowserIsVisible ("params", juce::var (o));
}

void PeilbalkEditor::timerCallback()
{
    if (! ready && web != nullptr && ++selfTestTicks == 90) // 3 s zonder 'klaar': kijk wat de pagina doet
        web->evaluateJavascript ("JSON.stringify({url:location.href,juce:typeof window.__JUCE__,init:window.__JUCE__&&JSON.stringify(window.__JUCE__.initialisationData).slice(0,80),state:window.__pbState?window.__pbState():'geen',body:document.body?document.body.innerText.slice(0,80):'geen body'})",
                                 [] (juce::WebBrowserComponent::EvaluationResult r) { if (auto* v = r.getResult()) stLog ("na 3 s zonder klaar: " + v->toString()); else if (auto* e = r.getError()) stLog ("na 3 s, fout: " + e->message); });
    if (! ready || web == nullptr) { // niets ophopen zolang de pagina nog laadt
        bl.resize (8192); br.resize (8192); while (proc.readAnalysis (bl.data(), br.data(), 8192) > 0) {}
        return;
    }
    if (paramsDirty.exchange (false)) sendParams();

    // zelftest voor de build (alleen met PEILBALK_SELFTEST=pad): na 4 s de staat van de webinterface wegschrijven
    if (! selfTestDone && ++selfTestTicks > 45)
    {
        selfTestDone = true;
        const auto out = juce::SystemStats::getEnvironmentVariable ("PEILBALK_SELFTEST", {});
        if (out.isNotEmpty())
            web->evaluateJavascript ("window.__pbState ? window.__pbState() : 'geen __pbState'",
                                     [out] (juce::WebBrowserComponent::EvaluationResult r)
                                     {
                                         juce::String txt;
                                         if (auto* v = r.getResult()) txt = v->toString();
                                         else if (auto* e = r.getError()) txt = "FOUT: " + e->message;
                                         juce::File (out).appendText ("staat: " + txt + "\n");
                                     });
    }

    const int maxFrames = 16384;
    if ((int) bl.size() < maxFrames) { bl.resize ((size_t) maxFrames); br.resize ((size_t) maxFrames); }
    int n = proc.readAnalysis (bl.data(), br.data(), maxFrames);
    if (n <= 0 && juce::SystemStats::getEnvironmentVariable ("PEILBALK_SELFTEST", {}).isNotEmpty())
    {   // zelftest zonder audio van de host: zelf een toon van 440 Hz sturen
        const double sr = proc.getSampleRateForUi() > 0 ? proc.getSampleRateForUi() : 48000.0;
        n = (int) (sr / 30.0);
        for (int i = 0; i < n; ++i) { const float v = 0.5f * (float) std::sin (selfPhase); bl[(size_t) i] = br[(size_t) i] = v; selfPhase += 2.0 * juce::MathConstants<double>::pi * 440.0 / sr; }
    }
    if (n <= 0) return;
    pcm.setSize ((size_t) n * 4, false);
    auto* d = static_cast<uint8_t*> (pcm.getData());
    for (int i = 0; i < n; ++i)
    {
        for (int c = 0; c < 2; ++c)
        {
            const float x = juce::jlimit (-1.0f, 1.0f, c == 0 ? bl[(size_t) i] : br[(size_t) i]);
            const auto s = (int16_t) juce::roundToInt (x * 32767.0f);
            d[i * 4 + c * 2] = (uint8_t) (s & 0xff);
            d[i * 4 + c * 2 + 1] = (uint8_t) ((s >> 8) & 0xff);
        }
    }
    auto* o = new juce::DynamicObject();
    o->setProperty ("d", juce::Base64::toBase64 (pcm.getData(), pcm.getSize()));
    o->setProperty ("sr", proc.getSampleRateForUi());
    web->emitEventIfBrowserIsVisible ("pcm", juce::var (o));
}
