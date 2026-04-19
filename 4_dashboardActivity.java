package com.example.ble_app;

import android.os.Bundle;
import android.util.Log;
import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.GridLayoutManager;
import com.example.ble_app.CellVoltageAdapter;
import com.example.ble_app.FaultAdapter;
import com.example.ble_app.TemperatureAdapter;

import com.example.ble_app.databinding.ActivityDashboardBinding;
import com.example.ble_app.FaultItem;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class DashboardActivity extends AppCompatActivity {

    public static final String EXTRA_JSON_DATA = "com.example.ble_app.JSON_DATA";
    private ActivityDashboardBinding binding;

    private final String[] FAULT_NAMES = {
            "Fault 1", "Fault 2", "Fault 3", "Fault 4",
            "Fault 5", "Fault 6", "Fault 7", "Fault 8",
            "Fault 9", "Fault 10", "Fault 11", "Fault 12",
            "Fault 13", "Fault 14", "Fault 15", "Fault 16"
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        binding = ActivityDashboardBinding.inflate(getLayoutInflater());
        setContentView(binding.getRoot());

        // Get the JSON data string passed from HomeFragment
        String jsonData = getIntent().getStringExtra(EXTRA_JSON_DATA);

        // Parse and display the data
        if (jsonData != null && !jsonData.isEmpty()) {
            parseAndDisplayData(jsonData);
        } else {
            // Handle case where no data was passed, maybe show a "No data" message
            Log.w("DashboardActivity", "No JSON data passed in intent.");
        }
    }

    private void parseAndDisplayData(String jsonString) {
        try {
            JSONObject jsonObject = new JSONObject(jsonString);

            int soc = jsonObject.getInt("soc");
            int soh = jsonObject.getInt("soh");
            int cycle = jsonObject.getInt("cycle");
            double packVoltage = Double.parseDouble(jsonObject.getString("pv"));
            String mosfetStatus = jsonObject.getString("ms");

            JSONArray faultsArray = jsonObject.getJSONArray("f");
            JSONArray tempsArray = jsonObject.getJSONArray("t");
            JSONArray cellsArray = jsonObject.getJSONArray("c");

            // Update UI
            binding.socProgressView.setProgress(soc);
            binding.textViewSoh.setText(String.format(Locale.getDefault(), "%d%%", soh));
            binding.textViewCycleIndex.setText(String.valueOf(cycle));
            binding.textViewVolt.setText(String.format(Locale.getDefault(), "%.2fV", packVoltage));

            if (mosfetStatus.length() == 2) {
                binding.switchDischargeMos.setChecked(mosfetStatus.charAt(0) == '1');
                binding.switchChargeMos.setChecked(mosfetStatus.charAt(1) == '1');
            }

            // Setup RecyclerViews
            setupFaultsRecyclerView(faultsArray);
            setupTemperaturesRecyclerView(tempsArray);
            setupVoltagesRecyclerView(cellsArray);

        } catch (JSONException e) {
            Log.e("DashboardActivity", "Error parsing JSON string", e);
        }
    }

    private void setupFaultsRecyclerView(JSONArray faultsArray) throws JSONException {
        List<FaultItem> faultItems = new ArrayList<>();
        for (int i = 0; i < faultsArray.length(); i++) {
            boolean isFaultActive = faultsArray.getInt(i) == 0;
            String faultName = (i < FAULT_NAMES.length) ? FAULT_NAMES[i] : "Unknown Fault";
            faultItems.add(new FaultItem(faultName, isFaultActive));
        }
        FaultAdapter adapter = new FaultAdapter(this, faultItems);
        binding.recyclerViewFaults.setLayoutManager(new GridLayoutManager(this, 2));
        binding.recyclerViewFaults.setAdapter(adapter);
    }

    private void setupTemperaturesRecyclerView(JSONArray tempsArray) throws JSONException {
        List<Integer> temperatureList = new ArrayList<>();
        for (int i = 0; i < tempsArray.length(); i++) {
            temperatureList.add(tempsArray.getInt(i));
        }
        TemperatureAdapter adapter = new TemperatureAdapter(temperatureList);
        binding.recyclerViewTemperatures.setLayoutManager(new GridLayoutManager(this, 3));
        binding.recyclerViewTemperatures.setAdapter(adapter);
    }

    private void setupVoltagesRecyclerView(JSONArray cellsArray) throws JSONException {
        List<Integer> cellVoltageList = new ArrayList<>();
        for (int i = 0; i < cellsArray.length(); i++) {
            cellVoltageList.add(cellsArray.getInt(i));
        }
        CellVoltageAdapter adapter = new CellVoltageAdapter(cellVoltageList);
        binding.recyclerViewVoltages.setLayoutManager(new GridLayoutManager(this, 4));
        binding.recyclerViewVoltages.setAdapter(adapter);
    }
}