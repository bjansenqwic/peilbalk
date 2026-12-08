#pragma once
#include <juce_gui_extra/juce_gui_extra.h>
#include "PluginProcessor.h"

class PeilbalkEditor : public juce::AudioProcessorEditor,
                       private juce::Timer,
                       private juce::AudioProcessorValueTreeState::Listener
{
public:
    explicit PeilbalkEditor (PeilbalkProcessor&);
    ~PeilbalkEditor() override;
    void resized() override;
    void paint (juce::Graphics& g) override { g.fillAll (juce::Colour (0xff1b1b1b)); }

private:
    void timerCallback() override;
    void parameterChanged (const juce::String& id, float v) override;
    void onWebEvent (const juce::var& v);
    void sendParams();
    std::optional<juce::WebBrowserComponent::Resource> getResource (const juce::String& url);

    PeilbalkProcessor& proc;
    std::unique_ptr<juce::WebBrowserComponent> web;
    bool ready = false;
    int selfTestTicks = 0; bool selfTestDone = false; double selfPhase = 0;
    std::atomic<bool> paramsDirty { true };
    std::vector<float> bl, br;
    juce::MemoryBlock pcm;
    static const juce::StringArray paramIds;
    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (PeilbalkEditor)
};
