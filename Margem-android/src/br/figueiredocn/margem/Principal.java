package br.figueiredocn.margem;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.*;
import android.print.*;
import android.provider.OpenableColumns;
import android.speech.tts.*;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.*;
import org.json.*;

/** A interface é a mesma do computador. Aqui fica só o que o navegador não alcança: arquivos, voz, impressão e microfone. */
public class Principal extends Activity {
  static final String BASE = "https://margem.local/";
  static final String CSP = "default-src 'self'; script-src 'self' blob:; worker-src blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob: data: https://api.github.com; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";
  static final int ESCOLHER = 1, SALVAR = 2, MICROFONE = 3;
  WebView wv; ValueCallback<Uri[]> escolha; PermissionRequest pedido; TextToSpeech tts; boolean ttsOk; final List<Uri> abertos = Collections.synchronizedList(new ArrayList<Uri>());
  File saida; OutputStream escrevendo;

  static String tipo(String n) {
    String e = n.substring(n.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
    switch (e) {
      case "html": return "text/html"; case "js": return "text/javascript"; case "css": return "text/css"; case "svg": return "image/svg+xml"; case "json": return "application/json";
      case "woff2": return "font/woff2"; case "woff": return "font/woff"; case "ttf": return "font/ttf"; case "webp": return "image/webp"; case "png": return "image/png"; case "jpg": return "image/jpeg";
      case "pdf": return "application/pdf"; case "md": return "text/markdown"; case "webm": return "audio/webm"; case "apk": return "application/vnd.android.package-archive"; case "docx": return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      default: return "application/octet-stream";
    }
  }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    wv = new WebView(this); wv.setBackgroundColor(0xffe4e6ec); setContentView(wv);
    WebSettings s = wv.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setUseWideViewPort(true); s.setLoadWithOverviewMode(true); s.setSupportZoom(false); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    wv.addJavascriptInterface(new Ponte(), "MargemAndroid"); wv.setOverScrollMode(View.OVER_SCROLL_NEVER);
    wv.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return servir(r.getUrl()); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String u) { if (u.startsWith(BASE)) return false; link(u); return true; }
    });
    wv.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (escolha != null) escolha.onReceiveValue(null); escolha = cb; boolean im = p.getAcceptTypes().length > 0; for (String t : p.getAcceptTypes()) if (!t.startsWith("image/")) im = false;
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(im ? "image/*" : "*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
        try { startActivityForResult(i, ESCOLHER); } catch (ActivityNotFoundException e) { escolha = null; aviso("Nenhum gerenciador de arquivos encontrado."); return false; } return true;
      }
      @Override public void onPermissionRequest(final PermissionRequest r) {
        runOnUiThread(new Runnable() { public void run() {
          if (!r.getOrigin().toString().startsWith("https://margem.local") || !Arrays.equals(r.getResources(), new String[] { PermissionRequest.RESOURCE_AUDIO_CAPTURE })) { r.deny(); return; }
          if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) r.grant(r.getResources()); else { pedido = r; requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, MICROFONE); }
        } });
      }
    });
    webviewAntigo();
    if (b == null) receber(getIntent());
    wv.loadUrl(BASE + "Margem.html");
  }

  /** Em tablets que ficaram sem atualizar o WebView, a interface não abre direito. Melhor avisar do que mostrar tela em branco. */
  void webviewAntigo() {
    java.util.regex.Matcher m = java.util.regex.Pattern.compile("Chrome/(\\d+)").matcher(wv.getSettings().getUserAgentString()); if (!m.find() || Integer.parseInt(m.group(1)) >= 111) return;
    new AlertDialog.Builder(this).setTitle("Atualize o WebView").setMessage("A Margem precisa de uma versão mais nova do Android System WebView, que é atualizado pela Play Store.").setPositiveButton("Atualizar", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int k) { link("https://play.google.com/store/apps/details?id=com.google.android.webview"); } }).setNegativeButton("Agora não", null).show();
  }

  /* A caneta: o botão lateral e a ponta borracha chegam de formas diferentes em cada fabricante. Aqui viram um só sinal:
     1 = botão lateral, 2 = ponta borracha. O toque segue para a página como um traço comum. */
  volatile int caneta;
  @Override public boolean dispatchTouchEvent(MotionEvent e) {
    int tipo = e.getToolType(e.getActionIndex()); if (tipo != MotionEvent.TOOL_TYPE_STYLUS && tipo != MotionEvent.TOOL_TYPE_ERASER) return super.dispatchTouchEvent(e);
    int a = e.getActionMasked(), bot = e.getButtonState(); boolean samsung = a >= 211 && a <= 214; /* 211 a 214: toque da S Pen com o botão apertado, em One UI mais antiga */ if (samsung) a -= 211;
    if (a == MotionEvent.ACTION_DOWN) { caneta = (samsung || (bot & (MotionEvent.BUTTON_STYLUS_PRIMARY | MotionEvent.BUTTON_STYLUS_SECONDARY | MotionEvent.BUTTON_SECONDARY)) != 0 ? 1 : 0) | (tipo == MotionEvent.TOOL_TYPE_ERASER ? 2 : 0); wv.requestUnbufferedDispatch(e); }
    if (bot == 0 && !samsung) return super.dispatchTouchEvent(e);
    int n = e.getPointerCount(); MotionEvent.PointerProperties[] p = new MotionEvent.PointerProperties[n]; MotionEvent.PointerCoords[] c = new MotionEvent.PointerCoords[n]; for (int i = 0; i < n; i++) { e.getPointerProperties(i, p[i] = new MotionEvent.PointerProperties()); c[i] = new MotionEvent.PointerCoords(); }
    int h = e.getHistorySize(); for (int i = 0; i < n; i++) if (h > 0) e.getHistoricalPointerCoords(i, 0, c[i]); else e.getPointerCoords(i, c[i]);
    MotionEvent x = MotionEvent.obtain(e.getDownTime(), h > 0 ? e.getHistoricalEventTime(0) : e.getEventTime(), samsung ? a : e.getAction(), n, p, c, e.getMetaState(), 0, e.getXPrecision(), e.getYPrecision(), e.getDeviceId(), e.getEdgeFlags(), e.getSource(), e.getFlags());
    for (int k = 1; k <= h; k++) { for (int i = 0; i < n; i++) if (k < h) e.getHistoricalPointerCoords(i, k, c[i]); else e.getPointerCoords(i, c[i]); x.addBatch(k < h ? e.getHistoricalEventTime(k) : e.getEventTime(), c, e.getMetaState()); }
    try { return super.dispatchTouchEvent(x); } finally { x.recycle(); }
  }

  WebResourceResponse servir(Uri u) {
    Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache");
    if ("api.github.com".equals(u.getHost()) && "https".equals(u.getScheme()) && String.valueOf(u.getPath()).startsWith("/repos/figueiredocn/Margem/releases")) return null;
    if (!"margem.local".equals(u.getHost())) return new WebResourceResponse("text/plain", "utf-8", 403, "Bloqueado", h, new ByteArrayInputStream(new byte[0]));
    String p = u.getPath() == null ? "" : u.getPath().substring(1);
    try {
      if (p.startsWith("_aberto/")) return new WebResourceResponse("application/octet-stream", null, 200, "OK", h, getContentResolver().openInputStream(abertos.get(Integer.parseInt(p.substring(8)))));
      if (p.endsWith(".html")) h.put("Content-Security-Policy", CSP);
      String t = tipo(p); return new WebResourceResponse(t, t.startsWith("text/") || t.contains("svg") || t.contains("json") ? "utf-8" : null, 200, "OK", h, getAssets().open("web/" + p));
    } catch (Exception e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Nao encontrado", h, new ByteArrayInputStream(new byte[0])); }
  }
  void link(String u) { if (u.startsWith("https://") || u.startsWith("http://") || u.startsWith("mailto:")) try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (ActivityNotFoundException e) { aviso("Nenhum aplicativo abre este link."); } }
  void aviso(String t) { Toast.makeText(this, t, Toast.LENGTH_LONG).show(); }
  void js(final String c) { runOnUiThread(new Runnable() { public void run() { if (wv != null) wv.evaluateJavascript(c, null); } }); }

  /* arquivos que chegam por "Abrir com" e "Compartilhar" */
  boolean receber(Intent i) {
    if (i == null || i.getAction() == null) return false; List<Uri> v = new ArrayList<>();
    if (Intent.ACTION_VIEW.equals(i.getAction()) && i.getData() != null) v.add(i.getData());
    else if (Intent.ACTION_SEND.equals(i.getAction())) { Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM); if (u != null) v.add(u); }
    else if (Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())) { ArrayList<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (l != null) v.addAll(l); }
    for (Uri u : v) if ("content".equals(u.getScheme())) abertos.add(u); return !v.isEmpty();
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); if (receber(i)) js("M.android.receber()"); }
  String nome(Uri u) {
    String n = null; try (Cursor c = getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) { if (c != null && c.moveToFirst()) n = c.getString(0); } catch (Exception e) { }
    if (n == null) n = String.valueOf(u.getLastPathSegment()); String t = getContentResolver().getType(u);
    if (n.lastIndexOf('.') < Math.max(1, n.length() - 6) && t != null) n += t.contains("pdf") ? ".pdf" : t.contains("epub") ? ".epub" : t.contains("png") ? ".png" : t.startsWith("image/") ? ".jpg" : ""; return n;
  }

  @Override protected void onActivityResult(int q, int r, Intent d) {
    if (q == ESCOLHER) {
      Uri[] v = null; if (r == RESULT_OK && d != null) { if (d.getClipData() != null) { v = new Uri[d.getClipData().getItemCount()]; for (int i = 0; i < v.length; i++) v[i] = d.getClipData().getItemAt(i).getUri(); } else if (d.getData() != null) v = new Uri[] { d.getData() }; }
      if (escolha != null) escolha.onReceiveValue(v); escolha = null;
    } else if (q == SALVAR) {
      final Uri u = r == RESULT_OK && d != null ? d.getData() : null; final File f = saida; if (u == null || f == null) { js("M.android.salvou(false)"); return; }
      new Thread() { public void run() { boolean ok = false; try (InputStream e = new FileInputStream(f); OutputStream s = getContentResolver().openOutputStream(u, "w")) { byte[] b = new byte[65536]; int n; while ((n = e.read(b)) > 0) s.write(b, 0, n); ok = true; } catch (Exception x) { } js("M.android.salvou(" + ok + (ok ? "" : ",true") + ")"); } }.start();
    }
  }
  @Override public void onRequestPermissionsResult(int q, String[] p, int[] r) { if (q == MICROFONE && pedido != null) { if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) pedido.grant(pedido.getResources()); else pedido.deny(); pedido = null; } }
  @Override public void onBackPressed() { wv.evaluateJavascript("window.M&&M.android?M.android.voltar():false", new ValueCallback<String>() { public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); } }); }
  @Override protected void onPause() { js("window.M&&M.android&&M.android.pausa()"); super.onPause(); }
  @Override protected void onDestroy() { if (tts != null) tts.shutdown(); if (wv != null) { ((ViewGroup) wv.getParent()).removeView(wv); wv.destroy(); wv = null; } super.onDestroy(); }

  class Ponte {
    @JavascriptInterface public int caneta() { return caneta; }
    @JavascriptInterface public void atualizar(final String url, final String soma) {
      if (!url.startsWith("https://github.com/figueiredocn/Margem/releases/download/")) { js("M.atualizar.fim('Endereço não aceito.')"); return; }
      new Thread() { public void run() {
        File f = new File(Saida.pasta(Principal.this), "Margem.apk"); String erro = null; java.net.HttpURLConnection c = null;
        try {
          c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection(); c.setConnectTimeout(15000); c.setReadTimeout(30000); if (c.getResponseCode() != 200) throw new IOException("Resposta " + c.getResponseCode()); long t = c.getContentLength(), feito = 0, ult = 0; java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-256");
          try (InputStream e = c.getInputStream(); OutputStream s = new FileOutputStream(f)) { byte[] b = new byte[65536]; int n; while ((n = e.read(b)) > 0) { s.write(b, 0, n); md.update(b, 0, n); feito += n; if (t > 0 && feito - ult > t / 40) { ult = feito; js("M.atualizar.prog&&M.atualizar.prog(" + (float) feito / t + ")"); } } }
          StringBuilder h = new StringBuilder(); for (byte x : md.digest()) h.append(String.format("%02x", x)); if (soma.length() > 0 && !soma.equals(h.toString())) throw new IOException("O arquivo veio incompleto.");
        } catch (Exception e) { erro = e instanceof IOException && e.getMessage() != null ? e.getMessage() : "Falha ao baixar."; } finally { if (c != null) c.disconnect(); }
        if (erro != null) { f.delete(); js("M.atualizar.fim(" + JSONObject.quote(erro) + ")"); return; }
        runOnUiThread(new Runnable() { public void run() { try { startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse("content://br.figueiredocn.margem.saida/Margem.apk"), "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); js("M.atualizar.fim()"); } catch (ActivityNotFoundException e) { js("M.atualizar.fim('O Android não abriu o instalador.')"); } } });
      } }.start();
    }
    @JavascriptInterface public String abertos() { JSONArray a = new JSONArray(); synchronized (abertos) { for (int i = 0; i < abertos.size(); i++) try { if (abertos.get(i) != null) a.put(new JSONObject().put("i", i).put("nome", nome(abertos.get(i)))); } catch (JSONException e) { } } return a.toString(); }
    @JavascriptInterface public void lido(int i) { if (i >= 0 && i < abertos.size()) abertos.set(i, null); }
    @JavascriptInterface public void link(final String u) { runOnUiThread(new Runnable() { public void run() { Principal.this.link(u); } }); }

    @JavascriptInterface public boolean salvarInicio(String n) { try { if (escrevendo != null) escrevendo.close(); File d = Saida.pasta(Principal.this); File[] v = d.listFiles(); if (v != null) for (File f : v) f.delete(); saida = new File(d, new File(n).getName()); escrevendo = new BufferedOutputStream(new FileOutputStream(saida)); return true; } catch (IOException e) { return false; } }
    @JavascriptInterface public boolean salvarParte(String b) { try { escrevendo.write(Base64.decode(b, Base64.NO_WRAP)); return true; } catch (Exception e) { return false; } }
    @JavascriptInterface public boolean salvarFim() {
      try { escrevendo.close(); escrevendo = null; } catch (Exception e) { return false; }
      runOnUiThread(new Runnable() { public void run() {
        new AlertDialog.Builder(Principal.this).setTitle(saida.getName()).setItems(new String[] { "Salvar no aparelho ou na nuvem", "Compartilhar" }, new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int k) {
          try {
            if (k == 0) startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(tipo(saida.getName())).putExtra(Intent.EXTRA_TITLE, saida.getName()), SALVAR);
            else { Uri u = new Uri.Builder().scheme("content").authority("br.figueiredocn.margem.saida").appendPath(saida.getName()).build(); Intent i = new Intent(Intent.ACTION_SEND).setType(tipo(saida.getName())).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(ClipData.newRawUri("", u)); startActivity(Intent.createChooser(i, null)); js("M.android.salvou(false)"); }
          } catch (ActivityNotFoundException e) { aviso("Nenhum aplicativo disponível para isso."); js("M.android.salvou(false)"); }
        } }).setOnCancelListener(new DialogInterface.OnCancelListener() { public void onCancel(DialogInterface d) { js("M.android.salvou(false)"); } }).show();
      } }); return true;
    }

    @JavascriptInterface public void falar(final String t, final float vel) {
      runOnUiThread(new Runnable() { public void run() {
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (tts != null && ttsOk) { dizer(t, vel); return; } if (tts != null) tts.shutdown();
        tts = new TextToSpeech(Principal.this, new TextToSpeech.OnInitListener() { public void onInit(int s) {
          ttsOk = s == TextToSpeech.SUCCESS; if (!ttsOk) { js("M.voz.terminou('sem voz')"); return; } int l = tts.setLanguage(new Locale("pt", "BR")); if (l < 0) aviso("A voz em português não está instalada. Veja Configurações, Conversão de texto em voz.");
          tts.setOnUtteranceProgressListener(new UtteranceProgressListener() { @Override public void onStart(String i) { } @Override public void onDone(String i) { js("M.voz.terminou()"); } @Override public void onError(String i) { js("M.voz.terminou('erro')"); } }); dizer(t, vel);
        } });
      } });
    }
    void dizer(String t, float vel) { tts.setSpeechRate(vel); int m = TextToSpeech.getMaxSpeechInputLength() - 1; tts.speak(t.length() > m ? t.substring(0, m) : t, TextToSpeech.QUEUE_FLUSH, null, "f"); }
    @JavascriptInterface public void calar() { runOnUiThread(new Runnable() { public void run() { getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); if (tts != null) tts.stop(); } }); }

    @JavascriptInterface public void imprimir(final String n) { runOnUiThread(new Runnable() { public void run() { ((PrintManager) getSystemService(PRINT_SERVICE)).print(n, wv.createPrintDocumentAdapter(n), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build()); } }); }
  }
}
