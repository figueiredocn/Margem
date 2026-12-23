package br.figueiredocn.margem;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

/** Entrega a outros aplicativos só o arquivo que a pessoa mandou compartilhar. */
public class Saida extends ContentProvider {
  static File pasta(Context c) { File d = new File(c.getCacheDir(), "saida"); d.mkdirs(); return d; }
  private File arq(Uri u) throws FileNotFoundException { File f = new File(pasta(getContext()), new File(String.valueOf(u.getLastPathSegment())).getName()); if (!f.isFile()) throw new FileNotFoundException(); return f; }
  @Override public boolean onCreate() { return true; }
  @Override public String getType(Uri u) { return Principal.tipo(String.valueOf(u.getLastPathSegment())); }
  @Override public ParcelFileDescriptor openFile(Uri u, String m) throws FileNotFoundException { if (!"r".equals(m)) throw new FileNotFoundException(); return ParcelFileDescriptor.open(arq(u), ParcelFileDescriptor.MODE_READ_ONLY); }
  @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
    try { File f = arq(u); MatrixCursor c = new MatrixCursor(new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE }); c.addRow(new Object[] { f.getName(), f.length() }); return c; } catch (FileNotFoundException e) { return null; }
  }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String s, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
