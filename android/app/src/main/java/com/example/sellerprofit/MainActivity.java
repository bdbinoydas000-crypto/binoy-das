package com.example.sellerprofit;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.google.android.material.button.MaterialButton;
import com.google.android.material.card.MaterialCardView;
import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;

import java.lang.reflect.Type;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class MainActivity extends AppCompatActivity {

    private EditText etBuyingPrice, etCommission, etShipping, etPackaging, etReturn, etMarketing, etDesiredProfit, etGst;
    private MaterialButton btnCalculate, btnReset, btnHistory;
    private MaterialCardView cardResult;
    private TextView tvSellingPrice, tvNetProfit, tvMargin, tvBreakdown;
    private RecyclerView rvHistory;
    
    private List<HistoryItem> historyList;
    private SharedPreferences sharedPreferences;
    private static final String PREFS_NAME = "SellerProfitPrefs";
    private static final String HISTORY_KEY = "history_list";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        // Initialize Views
        etBuyingPrice = findViewById(R.id.etBuyingPrice);
        etCommission = findViewById(R.id.etCommission);
        etShipping = findViewById(R.id.etShipping);
        etPackaging = findViewById(R.id.etPackaging);
        etReturn = findViewById(R.id.etReturn);
        etMarketing = findViewById(R.id.etMarketing);
        etGst = findViewById(R.id.etGst);
        etDesiredProfit = findViewById(R.id.etDesiredProfit);

        btnCalculate = findViewById(R.id.btnCalculate);
        btnReset = findViewById(R.id.btnReset);
        
        cardResult = findViewById(R.id.cardResult);
        tvSellingPrice = findViewById(R.id.tvSellingPrice);
        tvNetProfit = findViewById(R.id.tvNetProfit);
        tvMargin = findViewById(R.id.tvMargin);
        tvBreakdown = findViewById(R.id.tvBreakdown);

        sharedPreferences = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        loadHistory();

        btnCalculate.setOnClickListener(v -> calculateProfit());
        btnReset.setOnClickListener(v -> resetFields());
    }

    private void calculateProfit() {
        try {
            double bp = getDouble(etBuyingPrice);
            double c = getDouble(etCommission);
            double sc = getDouble(etShipping);
            double pc = getDouble(etPackaging);
            double rp = getDouble(etReturn);
            double mp = getDouble(etMarketing);
            double gst = getDouble(etGst);
            double dp = getDouble(etDesiredProfit);

            double gstRate = gst / 100.0;
            double otherPercent = (c + rp + mp) / 100.0;
            double denominator = (1.0 / (1.0 + gstRate)) - otherPercent;

            if (denominator <= 0) {
                Toast.makeText(this, "Costs are too high for this profit margin", Toast.LENGTH_SHORT).show();
                return;
            }

            double sp = (bp + sc + pc + dp) / denominator;
            double totalGst = sp - (sp / (1.0 + gstRate));
            double totalCommission = (c / 100.0) * sp;
            double totalMarketing = (mp / 100.0) * sp;
            double totalReturns = (rp / 100.0) * sp;
            double totalCosts = bp + totalCommission + sc + pc + totalReturns + totalMarketing + totalGst;
            double netProfit = (sp / (1.0 + gstRate)) - (bp + totalCommission + sc + pc + totalReturns + totalMarketing);
            double margin = (netProfit / sp) * 100.0;

            // Display Results
            cardResult.setVisibility(View.VISIBLE);
            tvSellingPrice.setText(String.format(Locale.getDefault(), "₹%.2f", sp));
            tvNetProfit.setText(String.format(Locale.getDefault(), "₹%.2f", netProfit));
            tvMargin.setText(String.format(Locale.getDefault(), "%.1f%%", margin));

            String breakdown = String.format(Locale.getDefault(),
                    "Buying: ₹%.2f\nGST: ₹%.2f\nComm: ₹%.2f\nShip/Pkg: ₹%.2f\nReturn: ₹%.2f\nMarket: ₹%.2f",
                    bp, totalGst, totalCommission, sc + pc, totalReturns, totalMarketing);
            tvBreakdown.setText(breakdown);

            // Save to History
            saveHistory(new HistoryItem(sp, netProfit, margin, System.currentTimeMillis()));

        } catch (Exception e) {
            Toast.makeText(this, "Please enter valid numbers", Toast.LENGTH_SHORT).show();
        }
    }

    private void resetFields() {
        etBuyingPrice.setText("");
        etCommission.setText("20");
        etShipping.setText("50");
        etPackaging.setText("10");
        etReturn.setText("5");
        etMarketing.setText("5");
        etGst.setText("18");
        etDesiredProfit.setText("");
        cardResult.setVisibility(View.GONE);
    }

    private double getDouble(EditText et) {
        String s = et.getText().toString();
        return s.isEmpty() ? 0 : Double.parseDouble(s);
    }

    private void saveHistory(HistoryItem item) {
        historyList.add(0, item);
        if (historyList.size() > 50) historyList.remove(50);
        
        SharedPreferences.Editor editor = sharedPreferences.edit();
        Gson gson = new Gson();
        String json = gson.toJson(historyList);
        editor.putString(HISTORY_KEY, json);
        editor.apply();
    }

    private void loadHistory() {
        String json = sharedPreferences.getString(HISTORY_KEY, null);
        Gson gson = new Gson();
        Type type = new TypeToken<ArrayList<HistoryItem>>() {}.getType();
        historyList = gson.fromJson(json, type);
        if (historyList == null) historyList = new ArrayList<>();
    }

    public static class HistoryItem {
        public double sellingPrice, netProfit, margin;
        public long timestamp;

        public HistoryItem(double sp, double np, double m, long t) {
            this.sellingPrice = sp;
            this.netProfit = np;
            this.margin = m;
            this.timestamp = t;
        }
    }
}
