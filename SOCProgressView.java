package com.example.test.ui.home;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.util.AttributeSet;
import android.view.View;

import androidx.annotation.Nullable;

public class SOCProgressView extends View {

    private Paint backgroundPaint;
    private Paint progressPaint;
    private Paint textPaint;

    private float progress = 0; // 0 to 100

    public SOCProgressView(Context context, @Nullable AttributeSet attrs) {
        super(context, attrs);
        init();
    }

    private void init() {
        backgroundPaint = new Paint();
        backgroundPaint.setColor(0xFF80D8FF); // Light Blue
        backgroundPaint.setStyle(Paint.Style.STROKE);
        backgroundPaint.setStrokeWidth(35);
        backgroundPaint.setAntiAlias(true);
        backgroundPaint.setStrokeCap(Paint.Cap.ROUND);

        progressPaint = new Paint();
        progressPaint.setColor(0xFF0288D1); // Blue
        progressPaint.setStyle(Paint.Style.STROKE);
        progressPaint.setStrokeWidth(35);
        progressPaint.setAntiAlias(true);
        progressPaint.setStrokeCap(Paint.Cap.ROUND);

        textPaint = new Paint();
        textPaint.setColor(0xFFFFFFFF); // White
        textPaint.setTextSize(80);
        textPaint.setTextAlign(Paint.Align.CENTER);
        textPaint.setAntiAlias(true);
    }

    public void setProgress(float progress) {
        this.progress = Math.max(0, Math.min(progress, 100));
        invalidate();
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);

        float padding = 40;
        float left = padding;
        float top = padding;
        float right = getWidth() - padding;
        float bottom = getHeight() - padding;

        RectF oval = new RectF(left, top, right, bottom);

        // Background arc
        canvas.drawArc(oval, 180, 180, false, backgroundPaint);

        // Progress arc
        canvas.drawArc(oval, 180, (180 * progress) / 100f, false, progressPaint);

        // Center text
        canvas.drawText("SOC", getWidth() / 2f, getHeight() / 2f - 20, textPaint);
        canvas.drawText((int) progress + "%", getWidth() / 2f, getHeight() / 2f + 60, textPaint);
    }
}
