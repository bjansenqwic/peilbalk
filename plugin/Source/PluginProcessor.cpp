#include "PluginProcessor.h"
#include "PluginEditor.h"

using APVTS = juce::AudioProcessorValueTreeState;

APVTS::ParameterLayout PeilbalkProcessor::createLayout()
{
    std::vector<std::unique_ptr<juce::RangedAudioParameter>> p;
    auto pct = juce::AudioParameterFloatAttributes().withLabel ("%")
                   .withStringFromValueFunction ([] (float v, int) { return juce::String (juce::roundToInt (v * 100)) + " %"; });
    p.push_back (std::make_unique<juce::AudioParameterBool> (juce::ParameterID { "on", 1 }, "Tape aan", false));
    p.push_back (std::make_unique<juce::AudioParameterFloat> (juce::ParameterID { "wow", 1 }, "Wow", juce::NormalisableRange<float> (0, 1), 0.25f, pct));
    p.push_back (std::make_unique<juce::AudioParameterFloat> (juce::ParameterID { "flutter", 1 }, "Flutter", juce::NormalisableRange<float> (0, 1), 0.2f, pct));
    p.push_back (std::make_unique<juce::AudioParameterFloat> (juce::ParameterID { "sat", 1 }, "Saturatie", juce::NormalisableRange<float> (0, 1), 0.35f, pct));
    p.push_back (std::make_unique<juce::AudioParameterFloat> (juce::ParameterID { "hiss", 1 }, "Ruis", juce::NormalisableRange<float> (0, 1), 0.1f, pct));
    p.push_back (std::make_unique<juce::AudioParameterFloat> (juce::ParameterID { "age", 1 }, "Slijtage", juce::NormalisableRange<float> (0, 1), 0.2f, pct));
    p.push_back (std::make_unique<juce::AudioParameterFloat> (juce::ParameterID { "mix", 1 }, "Mix", juce::NormalisableRange<float> (0, 1), 1.0f, pct));
    p.push_back (std::make_unique<juce::AudioParameterFloat> (juce::ParameterID { "out", 1 }, "Uitgang", juce::NormalisableRange<float> (-24, 12, 0.1f), 0.0f,
                 juce::AudioParameterFloatAttributes().withLabel ("dB").withStringFromValueFunction ([] (float v, int) { return juce::String (v, 1) + " dB"; })));
    return { p.begin(), p.end() };
}

PeilbalkProcessor::PeilbalkProcessor()
    : AudioProcessor (BusesProperties().withInput ("Input", juce::AudioChannelSet::stereo(), true)
                                       .withOutput ("Output", juce::AudioChannelSet::stereo(), true)),
      apvts (*this, nullptr, "PEILBALK", createLayout())
{
    pOn = apvts.getRawParameterValue ("on"); pWow = apvts.getRawParameterValue ("wow"); pFlutter = apvts.getRawParameterValue ("flutter");
    pSat = apvts.getRawParameterValue ("sat"); pHiss = apvts.getRawParameterValue ("hiss"); pAge = apvts.getRawParameterValue ("age");
    pMix = apvts.getRawParameterValue ("mix"); pOut = apvts.getRawParameterValue ("out");
    fifoL.assign ((size_t) fifo.getTotalSize(), 0.0f); fifoR.assign ((size_t) fifo.getTotalSize(), 0.0f);
}

bool PeilbalkProcessor::isBusesLayoutSupported (const BusesLayout& layouts) const
{
    const auto& in = layouts.getMainInputChannelSet(); const auto& out = layouts.getMainOutputChannelSet();
    if (out != juce::AudioChannelSet::mono() && out != juce::AudioChannelSet::stereo()) return false;
    return in == out;
}

void PeilbalkProcessor::prepareToPlay (double sampleRate, int samplesPerBlock)
{
    currentRate = sampleRate;
    tape.prepare (sampleRate);
    setLatencySamples (tape.latencySamples());
    const auto n = (size_t) juce::jmax (1, samplesPerBlock);
    wetL.assign (n, 0); wetR.assign (n, 0); dryL.assign (n, 0); dryR.assign (n, 0);
    outGain.reset (sampleRate, 0.03); mixS.reset (sampleRate, 0.03);
    outGain.setCurrentAndTargetValue (juce::Decibels::decibelsToGain (pOut->load()));
    mixS.setCurrentAndTargetValue (pMix->load());
    fifo.reset();
}

void PeilbalkProcessor::processBlock (juce::AudioBuffer<float>& buffer, juce::MidiBuffer&)
{
    juce::ScopedNoDenormals noDenormals;
    const int n = buffer.getNumSamples(), nch = juce::jmin (getTotalNumInputChannels(), buffer.getNumChannels());
    if (n <= 0 || nch <= 0) return;
    if ((size_t) n > wetL.size()) { wetL.resize ((size_t) n); wetR.resize ((size_t) n); dryL.resize ((size_t) n); dryR.resize ((size_t) n); }

    float* L = buffer.getWritePointer (0);
    float* R = nch > 1 ? buffer.getWritePointer (1) : L;
    const bool on = pOn->load() > 0.5f;
    TapeParams tp;
    if (on) { tp.wow = pWow->load(); tp.flutter = pFlutter->load(); tp.sat = pSat->load(); tp.hiss = pHiss->load(); tp.age = pAge->load(); }
    tape.process (L, R, wetL.data(), wetR.data(), dryL.data(), dryR.data(), n, tp);
    outGain.setTargetValue (juce::Decibels::decibelsToGain (pOut->load()));
    mixS.setTargetValue (on ? pMix->load() : 0.0f);
    for (int i = 0; i < n; ++i)
    {
        const float g = outGain.getNextValue(), mx = mixS.getNextValue();
        L[i] = (dryL[(size_t) i] + (wetL[(size_t) i] - dryL[(size_t) i]) * mx) * g;
        if (nch > 1) R[i] = (dryR[(size_t) i] + (wetR[(size_t) i] - dryR[(size_t) i]) * mx) * g;
    }
    for (int c = 2; c < buffer.getNumChannels(); ++c) buffer.clear (c, 0, n);

    // naar de analyzers: wat je hoort (na tape en uitgang)
    const auto scope = fifo.write (n);
    auto copy = [&] (int start, int size, int off) { if (size <= 0) return; std::copy (L + off, L + off + size, fifoL.begin() + start); std::copy (R + off, R + off + size, fifoR.begin() + start); };
    copy (scope.startIndex1, scope.blockSize1, 0);
    copy (scope.startIndex2, scope.blockSize2, scope.blockSize1);
}

int PeilbalkProcessor::readAnalysis (float* l, float* r, int maxFrames)
{
    const auto scope = fifo.read (juce::jmin (maxFrames, fifo.getNumReady()));
    int k = 0;
    auto take = [&] (int start, int size) { for (int i = 0; i < size; ++i, ++k) { l[k] = fifoL[(size_t) (start + i)]; r[k] = fifoR[(size_t) (start + i)]; } };
    take (scope.startIndex1, scope.blockSize1);
    take (scope.startIndex2, scope.blockSize2);
    return k;
}

juce::AudioProcessorEditor* PeilbalkProcessor::createEditor() { return new PeilbalkEditor (*this); }

void PeilbalkProcessor::getStateInformation (juce::MemoryBlock& destData)
{
    auto state = apvts.copyState();
    state.setProperty ("ui", getUiState(), nullptr);
    if (auto xml = state.createXml()) copyXmlToBinary (*xml, destData);
}

void PeilbalkProcessor::setStateInformation (const void* data, int sizeInBytes)
{
    if (auto xml = getXmlFromBinary (data, sizeInBytes))
        if (xml->hasTagName (apvts.state.getType()))
        {
            auto vt = juce::ValueTree::fromXml (*xml);
            setUiState (vt.getProperty ("ui").toString());
            apvts.replaceState (vt);
        }
}

juce::AudioProcessor* JUCE_CALLTYPE createPluginFilter() { return new PeilbalkProcessor(); }
