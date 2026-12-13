package com.kasojol.sumenep;

import android.os.Build;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Kunci aplikasi dengan sidik jari / wajah / PIN layar HP (BiometricPrompt). */
@CapacitorPlugin(name = "RfBiometric")
public class RfBiometricPlugin extends Plugin {
    /** Android 11+: biometrik atau PIN/pola HP. Di bawahnya: hanya biometrik. */
    private static int authenticators() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            return BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL;
        }
        return BiometricManager.Authenticators.BIOMETRIC_WEAK;
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        boolean ok = BiometricManager.from(getContext()).canAuthenticate(authenticators())
            == BiometricManager.BIOMETRIC_SUCCESS;
        JSObject result = new JSObject();
        result.put("available", ok);
        call.resolve(result);
    }

    @PluginMethod
    public void authenticate(final PluginCall call) {
        final String title = call.getString("title", "Buka Kas Ojol Sumenep");
        final FragmentActivity activity = getActivity();
        if (activity == null) {
            call.reject("Aplikasi tidak aktif.");
            return;
        }
        activity.runOnUiThread(() -> {
            try {
                BiometricPrompt prompt = new BiometricPrompt(
                    activity,
                    ContextCompat.getMainExecutor(activity),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            call.resolve();
                        }

                        @Override
                        public void onAuthenticationError(int errorCode, CharSequence errString) {
                            call.reject(errString == null ? "Dibatalkan." : errString.toString());
                        }
                    });
                BiometricPrompt.PromptInfo.Builder info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(title)
                    .setAllowedAuthenticators(authenticators());
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
                    info.setNegativeButtonText("Batal");
                }
                prompt.authenticate(info.build());
            } catch (Exception e) {
                call.reject("Verifikasi tidak tersedia.");
            }
        });
    }
}
