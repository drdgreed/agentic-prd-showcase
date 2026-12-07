"""Small PDFs for the checks, written byte by byte (no library): a text PDF, one page per list of lines, in
Helvetica; and a scan-like one, each page only a picture. A protected PDF needs pypdf to encrypt it (protected()).

Also a command, for e2e/packaged.spec.ts, which makes its PDF with the bundled Python:
    python pdfs.py text OUT.pdf "first line" "second line" ...      (one page)
"""
import sys

FONT = b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'


def _escape(line):
    return line.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)').encode('cp1252')


def _stream(data, extra=b''):
    return b'<< /Length %d %s>>\nstream\n' % (len(data), extra) + data + b'\nendstream'


def _pdf(pages):
    """pages: [(content stream, resources dictionary)] -> the bytes of a PDF 1.4 file with a correct xref table."""
    objs = [b'<< /Type /Catalog /Pages 2 0 R >>', None, FONT, _stream(b'\x80', b'/Type /XObject /Subtype /Image /Width 1 '
                                                                          b'/Height 1 /ColorSpace /DeviceGray /BitsPerComponent 8 ')]
    kids = []
    for content, resources in pages:
        objs.append(_stream(content))
        objs.append(b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources %s /Contents %d 0 R >>'
                    % (resources, len(objs)))
        kids.append(b'%d 0 R' % len(objs))
    objs[1] = b'<< /Type /Pages /Kids [%s] /Count %d >>' % (b' '.join(kids), len(kids))
    out, offsets = bytearray(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'), []
    for i, body in enumerate(objs, 1):
        offsets.append(len(out))
        out += b'%d 0 obj\n' % i + body + b'\nendobj\n'
    xref = len(out)
    out += b'xref\n0 %d\n0000000000 65535 f \n' % (len(objs) + 1) + b''.join(b'%010d 00000 n \n' % o for o in offsets)
    out += b'trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n' % (len(objs) + 1, xref)
    return bytes(out)


def _text(pages):
    return _pdf([(b'BT /F1 11 Tf 14 TL 72 740 Td ' + b' '.join(b'(%s) Tj T*' % _escape(ln) for ln in lines) + b' ET',
                  b'<< /Font << /F1 3 0 R >> >>') for lines in pages])


def text(path, pages):
    """A PDF whose pages carry these lines as text (cp1252, so accents are fine)."""
    with open(str(path), 'wb') as f:
        f.write(_text(pages))
    return str(path)


def scan(path, n=2):
    """A PDF like a scan: each page is a picture filling it, with no text at all."""
    with open(str(path), 'wb') as f:
        f.write(_pdf([(b'q 612 0 0 792 0 0 cm /Im1 Do Q', b'<< /XObject << /Im1 4 0 R >> >>')] * n))
    return str(path)


def protected(path, pages, user_password=''):
    """A text PDF encrypted with pypdf (RC4, which needs no other library). With no user password it opens without
    asking, as many protected PDFs do; PRD Builder refuses it all the same."""
    import io
    from pypdf import PdfReader, PdfWriter
    w = PdfWriter(clone_from=PdfReader(io.BytesIO(_text(pages))))
    w.encrypt(user_password=user_password, owner_password='owner-secret', algorithm='RC4-128')
    with open(str(path), 'wb') as f:
        w.write(f)
    return str(path)


if __name__ == '__main__':
    if sys.argv[1:2] != ['text'] or len(sys.argv) < 4:
        sys.exit('usage: pdfs.py text OUT.pdf LINE [LINE ...]')
    text(sys.argv[2], [sys.argv[3:]])
