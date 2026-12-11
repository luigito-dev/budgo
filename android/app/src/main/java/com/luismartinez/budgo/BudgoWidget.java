package com.luismartinez.budgo;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget de Budgo: balance del presupuesto y los próximos pagos. Los textos vienen de la app (en el idioma escogido). */
public class BudgoWidget extends AppWidgetProvider {
    static final String PREFS = "budgo_widget";
    static final String KEY = "data";
    private static final int[] ROWS = {R.id.row1, R.id.row2, R.id.row3, R.id.row4};
    private static final int[] AMTS = {R.id.amt1, R.id.amt2, R.id.amt3, R.id.amt4};
    private static final int[] LINES = {R.id.line1, R.id.line2, R.id.line3, R.id.line4};

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
    }

    static void refreshAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, BudgoWidget.class));
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
    }

    private static PendingIntent open(Context ctx, String action, int code) {
        Intent i = new Intent(ctx, MainActivity.class);
        i.putExtra("widgetAction", action);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(ctx, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static RemoteViews build(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_budgo);
        int shown = 0;
        try {
            JSONObject d = new JSONObject(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "{}"));
            v.setTextViewText(R.id.wTitle, d.optString("t", "Budgo"));
            v.setTextViewText(R.id.wBalLabel, d.optString("bl", "Balance"));
            v.setTextViewText(R.id.wBal, d.optString("b", "—"));
            v.setTextColor(R.id.wBal, d.optBoolean("neg", false) ? 0xFFD03A40 : 0xFF14995A);
            v.setTextViewText(R.id.wIn, d.optString("i", ""));
            v.setTextViewText(R.id.wOut, d.optString("o", ""));
            v.setTextViewText(R.id.wNext, d.optString("nl", ""));
            JSONArray items = d.optJSONArray("items");
            if (items != null) {
                for (int k = 0; k < items.length() && shown < ROWS.length; k++) {
                    JSONObject it = items.getJSONObject(k);
                    v.setTextViewText(ROWS[shown], it.optString("n", ""));
                    v.setTextViewText(AMTS[shown], it.optString("a", ""));
                    v.setViewVisibility(LINES[shown], View.VISIBLE);
                    shown++;
                }
            }
            v.setTextViewText(R.id.wEmpty, d.optString("e", "✓"));
        } catch (Exception ignored) {
            v.setTextViewText(R.id.wTitle, "Budgo");
            v.setTextViewText(R.id.wBal, "—");
        }
        for (int k = shown; k < LINES.length; k++) v.setViewVisibility(LINES[k], View.GONE);
        v.setViewVisibility(R.id.wEmpty, shown == 0 ? View.VISIBLE : View.GONE);
        v.setOnClickPendingIntent(R.id.wRoot, open(ctx, "abrir", 1));
        v.setOnClickPendingIntent(R.id.wAddOut, open(ctx, "gasto", 2));
        v.setOnClickPendingIntent(R.id.wAddIn, open(ctx, "ingreso", 3));
        return v;
    }
}
