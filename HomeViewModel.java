package com.example.test.ui.home;

import androidx.lifecycle.LiveData;
import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;

import org.json.JSONObject;

import java.util.HashMap;
import java.util.Map;

public class HomeViewModel extends ViewModel {

    private final MutableLiveData<Map<String, String>> formData = new MutableLiveData<>();

    public HomeViewModel() {
        loadStaticJsonData();
    }

    private void loadStaticJsonData() {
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

            Map<String, String> infoMap = new HashMap<>();
            infoMap.put("bluetooth_name", infoObject.getString("bluetooth_name"));
            infoMap.put("device_model", infoObject.getString("device_model"));
            infoMap.put("version", infoObject.getString("version"));
            infoMap.put("bms_id", infoObject.getString("bms_id"));
            infoMap.put("soc_fix_status", infoObject.getString("soc_fix_status"));

            formData.setValue(infoMap);

        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    public LiveData<Map<String, String>> getFormData() {
        return formData;
    }

    public void updateField(String key, String value) {
        if (formData.getValue() != null) {
            Map<String, String> currentData = new HashMap<>(formData.getValue());
            currentData.put(key, value);
            formData.setValue(currentData);
        }
    }
}
