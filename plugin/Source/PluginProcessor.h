#pragma once
#include <juce_audio_processors/juce_audio_processors.h>
#include "Tape.h"

class PeilbalkProcessor : public juce::AudioProcessor
{
public:
    PeilbalkProcessor();
    ~PeilbalkProcessor() override = default;

    void prepareToPlay (double sampleRate, int samplesPerBlock) override;
    void releaseResources() override {}
    bool isBusesLayoutSupported (const BusesLayout& layouts) const override;
    void processBlock (juce::AudioBuffer<float>&, juce::MidiBuffer&) override;

    juce::AudioProcessorEditor* createEditor() override;
    bool hasEditor() const override { return true; }

    const juce::String getName() const override { return "Peilbalk"; }
    bool acceptsMidi() const override { return false; }
    bool producesMidi() const override { return false; }
    bool isMidiEffect() const override { return false; }
    double getTailLengthSeconds() const override { return 0.0; }

    int getNumPrograms() override { return 1; }
    int getCurrentProgram() override { return 0; }
    void setCurrentProgram (int) override {}
    const juce::String getProgramName (int) override { return {}; }
    void changeProgramName (int, const juce::String&) override {}

    void getStateInformation (juce::MemoryBlock& destData) override;
    void setStateInformation (const void* data, int sizeInBytes) override;

    juce::AudioProcessorValueTreeState apvts;
    static juce::AudioProcessorValueTreeState::ParameterLayout createLayout();

    // audio voor de analyzers: de editor leest dit uit (lock-vrij)
    int readAnalysis (float* l, float* r, int maxFrames);
    double getSampleRateForUi() const { return currentRate.load(); }
    void setUiState (const juce::String& s) { const juce::ScopedLock sl (uiLock); uiState = s; }
    juce::String getUiState() const { const juce::ScopedLock sl (uiLock); return uiState; }

private:
    juce::String uiState;   // bewaarde instellingen van de webinterface (indeling van de balk)
    juce::CriticalSection uiLock;
    TapeCore tape;
    std::vector<float> wetL, wetR, dryL, dryR;
    juce::AbstractFifo fifo { 1 << 16 };
    std::vector<float> fifoL, fifoR;
    std::atomic<double> currentRate { 48000.0 };
    juce::SmoothedValue<float> outGain, mixS;
    std::atomic<float>* pOn = nullptr; std::atomic<float>* pWow = nullptr; std::atomic<float>* pFlutter = nullptr;
    std::atomic<float>* pSat = nullptr; std::atomic<float>* pHiss = nullptr; std::atomic<float>* pAge = nullptr;
    std::atomic<float>* pMix = nullptr; std::atomic<float>* pOut = nullptr;
    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (PeilbalkProcessor)
};
