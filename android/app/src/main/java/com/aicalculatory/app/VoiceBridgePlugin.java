package com.aicalculatory.app;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.ArrayList;
import java.util.Locale;

/**
 * Native Android Voice Bridge for AI Calculator Y.
 * Provides on-demand SpeechRecognizer (STT) and TextToSpeech (TTS)
 * for English (en-IN), Bengali (bn-IN), and Hindi (hi-IN).
 * Never records in the background and releases resources when stopped.
 */
@CapacitorPlugin(
    name = "VoiceBridge",
    permissions = {
        @Permission(
            alias = "microphone",
            strings = { Manifest.permission.RECORD_AUDIO }
        )
    }
)
public class VoiceBridgePlugin extends Plugin {
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private SpeechRecognizer speechRecognizer;
    private TextToSpeech textToSpeech;
    private boolean ttsReady = false;
    private boolean isListening = false;
    private String pendingLocale = "en-IN";
    private String pendingSpeakText = null;
    private String pendingSpeakLocale = "en-IN";

    private Locale resolveLocale(String bcp47) {
        if (bcp47 == null || bcp47.trim().isEmpty()) {
            return new Locale("en", "IN");
        }
        String normalized = bcp47.trim().replace('_', '-');
        String[] parts = normalized.split("-");
        if (parts.length >= 2) {
            return new Locale(parts[0], parts[1]);
        }
        return new Locale(parts[0]);
    }

    private void emitState(boolean listening) {
        isListening = listening;
        JSObject obj = new JSObject();
        obj.put("listening", listening);
        notifyListeners("speechState", obj);
    }

    private void emitSpeechError(int code, String message) {
        JSObject obj = new JSObject();
        obj.put("code", code);
        obj.put("message", message);
        notifyListeners("speechError", obj);
    }

    private void destroyRecognizer() {
        mainHandler.post(() -> {
            if (speechRecognizer != null) {
                try {
                    speechRecognizer.cancel();
                } catch (Exception ignored) {}
                try {
                    speechRecognizer.destroy();
                } catch (Exception ignored) {}
                speechRecognizer = null;
            }
            emitState(false);
        });
    }

    @PluginMethod
    public void startListening(PluginCall call) {
        pendingLocale = call.getString("language", "en-IN");

        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "microphonePermissionCallback");
            return;
        }
        beginRecognition(call, pendingLocale);
    }

    @PermissionCallback
    private void microphonePermissionCallback(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            beginRecognition(call, pendingLocale);
        } else {
            call.reject("Microphone permission is required for voice input. Please allow it in Android Settings.");
        }
    }

    private void beginRecognition(PluginCall call, String languageTag) {
        mainHandler.post(() -> {
            if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
                call.reject("Speech recognition is not available on this device.");
                return;
            }

            if (speechRecognizer != null) {
                try {
                    speechRecognizer.cancel();
                    speechRecognizer.destroy();
                } catch (Exception ignored) {}
                speechRecognizer = null;
            }

            speechRecognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
            speechRecognizer.setRecognitionListener(new RecognitionListener() {
                @Override
                public void onReadyForSpeech(Bundle params) {
                    emitState(true);
                }

                @Override
                public void onBeginningOfSpeech() {
                    emitState(true);
                }

                @Override
                public void onRmsChanged(float rmsdB) {}

                @Override
                public void onBufferReceived(byte[] buffer) {}

                @Override
                public void onEndOfSpeech() {
                    emitState(false);
                }

                @Override
                public void onError(int error) {
                    String msg;
                    switch (error) {
                        case SpeechRecognizer.ERROR_AUDIO:
                            msg = "Audio recording error. Please try again.";
                            break;
                        case SpeechRecognizer.ERROR_NETWORK:
                        case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                            msg = "Network error during voice recognition. Check your connection.";
                            break;
                        case SpeechRecognizer.ERROR_NO_MATCH:
                            msg = "Could not hear any speech clearly. Please try again.";
                            break;
                        case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                            msg = "No speech detected. Tap the microphone and speak again.";
                            break;
                        case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                            msg = "Microphone permission was denied.";
                            break;
                        case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                            msg = "Speech recognizer is busy. Please wait a moment and retry.";
                            break;
                        default:
                            msg = "Voice recognition failed. Please try again.";
                            break;
                    }
                    emitSpeechError(error, msg);
                    destroyRecognizer();
                }

                @Override
                public void onResults(Bundle results) {
                    ArrayList<String> matches = results != null
                        ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        : null;
                    if (matches != null && !matches.isEmpty()) {
                        JSObject obj = new JSObject();
                        obj.put("text", matches.get(0));
                        obj.put("isFinal", true);
                        notifyListeners("speechResult", obj);
                    }
                    destroyRecognizer();
                }

                @Override
                public void onPartialResults(Bundle partialResults) {
                    ArrayList<String> matches = partialResults != null
                        ? partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        : null;
                    if (matches != null && !matches.isEmpty()) {
                        JSObject obj = new JSObject();
                        obj.put("text", matches.get(0));
                        obj.put("isFinal", false);
                        notifyListeners("speechResult", obj);
                    }
                }

                @Override
                public void onEvent(int eventType, Bundle params) {}
            });

            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, languageTag);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, languageTag);
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);

            try {
                speechRecognizer.startListening(intent);
                JSObject res = new JSObject();
                res.put("started", true);
                res.put("language", languageTag);
                call.resolve(res);
            } catch (Exception e) {
                destroyRecognizer();
                call.reject("Unable to start voice recognition: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void stopListening(PluginCall call) {
        mainHandler.post(() -> {
            if (speechRecognizer != null && isListening) {
                try {
                    speechRecognizer.stopListening();
                } catch (Exception ignored) {}
            }
            JSObject res = new JSObject();
            res.put("stopped", true);
            call.resolve(res);
        });
    }

    @PluginMethod
    public void cancelListening(PluginCall call) {
        destroyRecognizer();
        JSObject res = new JSObject();
        res.put("cancelled", true);
        call.resolve(res);
    }

    private void initTtsIfNeeded() {
        if (textToSpeech != null) return;
        textToSpeech = new TextToSpeech(getContext(), status -> {
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true;
                textToSpeech.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override
                    public void onStart(String utteranceId) {}

                    @Override
                    public void onDone(String utteranceId) {
                        mainHandler.post(() -> notifyListeners("ttsDone", new JSObject()));
                    }

                    @Override
                    public void onError(String utteranceId) {
                        mainHandler.post(() -> {
                            JSObject obj = new JSObject();
                            obj.put("message", "Unable to play voice output.");
                            notifyListeners("ttsError", obj);
                        });
                    }
                });
                if (pendingSpeakText != null) {
                    String txt = pendingSpeakText;
                    String loc = pendingSpeakLocale;
                    pendingSpeakText = null;
                    speakInternal(txt, loc);
                }
            } else {
                ttsReady = false;
                JSObject obj = new JSObject();
                obj.put("message", "Text-to-Speech engine is unavailable on this device.");
                notifyListeners("ttsError", obj);
            }
        });
    }

    private void speakInternal(String text, String languageTag) {
        if (textToSpeech == null || !ttsReady) return;
        Locale locale = resolveLocale(languageTag);
        int availability = textToSpeech.isLanguageAvailable(locale);
        if (availability == TextToSpeech.LANG_MISSING_DATA || availability == TextToSpeech.LANG_NOT_SUPPORTED) {
            Locale baseLocale = new Locale(locale.getLanguage());
            int baseAvail = textToSpeech.isLanguageAvailable(baseLocale);
            if (baseAvail >= TextToSpeech.LANG_AVAILABLE) {
                textToSpeech.setLanguage(baseLocale);
            } else {
                textToSpeech.setLanguage(Locale.ENGLISH);
            }
        } else {
            textToSpeech.setLanguage(locale);
        }
        String utteranceId = "ai_calc_y_" + System.currentTimeMillis();
        textToSpeech.speak(text, TextToSpeech.QUEUE_FLUSH, null, utteranceId);
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        String languageTag = call.getString("language", "en-IN");
        if (text == null || text.trim().isEmpty()) {
            call.reject("Nothing to read aloud.");
            return;
        }
        mainHandler.post(() -> {
            if (textToSpeech == null) {
                pendingSpeakText = text;
                pendingSpeakLocale = languageTag;
                initTtsIfNeeded();
            } else if (!ttsReady) {
                pendingSpeakText = text;
                pendingSpeakLocale = languageTag;
            } else {
                speakInternal(text, languageTag);
            }
            JSObject res = new JSObject();
            res.put("speaking", true);
            call.resolve(res);
        });
    }

    @PluginMethod
    public void stopSpeaking(PluginCall call) {
        mainHandler.post(() -> {
            pendingSpeakText = null;
            if (textToSpeech != null) {
                try {
                    textToSpeech.stop();
                } catch (Exception ignored) {}
            }
            notifyListeners("ttsDone", new JSObject());
            JSObject res = new JSObject();
            res.put("stopped", true);
            call.resolve(res);
        });
    }

    @Override
    protected void handleOnDestroy() {
        destroyRecognizer();
        if (textToSpeech != null) {
            try {
                textToSpeech.stop();
                textToSpeech.shutdown();
            } catch (Exception ignored) {}
            textToSpeech = null;
            ttsReady = false;
        }
        super.handleOnDestroy();
    }
}
