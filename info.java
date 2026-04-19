package com.example.ble_app;

import androidx.appcompat.app.AppCompatActivity;
import android.os.Bundle;
import android.widget.TextView;
import org.json.JSONObject;

public class InfoActivity extends AppCompatActivity {  // Changed to extend AppCompatActivity

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.info_activity);

        // Load and display the JSON data directly
        displayJsonData();
    }

    private void displayJsonData() {
        try {
            String jsonString = "{\n" +
                    "  \"basicInfo\": {\n" +
                    "    \"bluetooth_name\": \"MyDevice_BT\",\n" +
                    "    \"device_model\": \"Realme X7 Pro\",\n" +
                    "    \"version\": \"1.2.3\",\n" +
                    "    \"bms_id\": \"BMS12345\",\n" +
                    "    \"soc_fix_status\": \"Enabled\"\n" +
                    "  }\n" +
                    "}";

            JSONObject jsonObject = new JSONObject(jsonString);
            JSONObject infoObject = jsonObject.getJSONObject("basicInfo");

            // Update UI with the JSON data
            ((TextView) findViewById(R.id.bluetooth_title)).setText(infoObject.getString("bluetooth_name"));
            ((TextView) findViewById(R.id.device_model)).setText(infoObject.getString("device_model"));
            ((TextView) findViewById(R.id.version)).setText(infoObject.getString("version"));
            ((TextView) findViewById(R.id.bms_id)).setText(infoObject.getString("bms_id"));
            ((TextView) findViewById(R.id.soc_fix_status)).setText(infoObject.getString("soc_fix_status"));

        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}