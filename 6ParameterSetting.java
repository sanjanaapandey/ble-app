package com.example.ble_app.ui.activities;

import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

import com.example.ble_app.R;
import com.example.ble_app.SettingParameter;

import java.util.ArrayList;
import java.util.List;

public class ParameterSetting extends AppCompatActivity {

    public static String EXTRA_SETTING_ID = "setting_id";

    private LinearLayout parametersContainer;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.parameter_setting);

        parametersContainer = findViewById(R.id.parameters_container);

        // Get the setting ID from intent
        int settingId = getIntent().getIntExtra(EXTRA_SETTING_ID, 0);

        // Load appropriate parameters based on setting ID
        loadParameters(settingId);
    }

    private void loadParameters(int settingId) {
        // Clear any existing views
        parametersContainer.removeAllViews();

        // Get parameters for this setting
        List<SettingParameter> parameters = getParametersForSetting(settingId);

        // Inflate and add parameter views
        for (SettingParameter param : parameters) {
            View paramView = getLayoutInflater().inflate(R.layout.item_parameter, parametersContainer, false);

            TextView nameText = paramView.findViewById(R.id.param_name);
            TextView valueText = paramView.findViewById(R.id.param_value);
            EditText inputEdit = paramView.findViewById(R.id.param_input);
            Button changeBtn = paramView.findViewById(R.id.param_change_btn);

            nameText.setText(param.getName());
            valueText.setText(param.getValue());

            // Set up change button click listener
            changeBtn.setOnClickListener(v -> {
                String newValue = inputEdit.getText().toString();
                // Handle value change here
                updateParameter(settingId, param.getId(), newValue, param.getName());
                valueText.setText(newValue);
                inputEdit.setText("");
            });

            parametersContainer.addView(paramView);
        }
    }

    private List<SettingParameter> getParametersForSetting(int settingId) {
        // Return different parameters based on settingId
        List<SettingParameter> parameters = new ArrayList<>();

        switch (settingId) {
            case 1: // Basic Info
                parameters.add(new SettingParameter(101, "cell over voltage", "1000-5000"));
                parameters.add(new SettingParameter(102, "cell under voltage", "1000-5000"));
                parameters.add(new SettingParameter(103, "pack over voltage", "0-999"));
                parameters.add(new SettingParameter(104, "pack under voltage", "0-999"));
                break;
            case 2: // Origin Setting
                parameters.add(new SettingParameter(201, "Origin Voltage", "48.0V"));
                parameters.add(new SettingParameter(202, "Origin Current", "10.0A"));
                break;
            case 3: // Protection Params
                parameters.add(new SettingParameter(301, "Over Voltage", "58.0V"));
                parameters.add(new SettingParameter(302, "Under Voltage", "42.0V"));
                parameters.add(new SettingParameter(303, "Over Current", "15.0A"));
                break;
            // Add cases for other setting IDs
            default:
                parameters.add(new SettingParameter(0, "Unknown Parameter", "N/A"));
        }

        return parameters;
    }

    private void updateParameter(int settingId, int paramId, String newValue, String nameText) {
        // Implement your logic to update the parameter value
        // This could involve sending data to BLE device, saving to preferences, etc.

        Toast.makeText(this, "Updated setting " + nameText + " param "  + newValue, Toast.LENGTH_SHORT).show();
//        Toast.makeText(this, "Updated setting " + settingId + " param " + paramId + " to " + newValue, Toast.LENGTH_SHORT).show();
    }
}