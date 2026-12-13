package dev.islamzaoui.nyxscanner.scan

import java.io.OutputStream

/** A JPEG-compressed RGB page image. */
class JpegPage(val jpeg: ByteArray, val width: Int, val height: Int)

/**
 * A minimal image-only PDF that embeds the JPEG bytes as they are, which keeps
 * files far smaller than drawing bitmaps into `android.graphics.pdf.PdfDocument`.
 */
object PdfWriter {
    private const val PAGE_WIDTH = 595 // A4 width in points

    fun write(out: OutputStream, pages: List<JpegPage>) {
        var position = 0
        val offsets = mutableListOf<Int>()
        fun emit(bytes: ByteArray) {
            out.write(bytes)
            position += bytes.size
        }
        fun emit(text: String) = emit(text.toByteArray(Charsets.ISO_8859_1))
        fun begin(number: Int) {
            offsets += position
            emit("$number 0 obj\n")
        }

        emit("%PDF-1.4\n")
        // Objects 1 and 2 are the catalog and page tree; each page then takes three.
        begin(1)
        emit("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n")
        begin(2)
        val kids = pages.indices.joinToString(" ") { "${3 + it * 3} 0 R" }
        emit("<< /Type /Pages /Kids [$kids] /Count ${pages.size} >>\nendobj\n")

        pages.forEachIndexed { index, page ->
            val number = 3 + index * 3
            val height = PAGE_WIDTH * page.height / page.width
            begin(number)
            emit(
                "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 $PAGE_WIDTH $height] " +
                    "/Resources << /XObject << /Im ${number + 2} 0 R >> >> " +
                    "/Contents ${number + 1} 0 R >>\nendobj\n"
            )
            val content = "q $PAGE_WIDTH 0 0 $height 0 0 cm /Im Do Q"
            begin(number + 1)
            emit("<< /Length ${content.length} >>\nstream\n$content\nendstream\nendobj\n")
            begin(number + 2)
            emit(
                "<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} " +
                    "/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode " +
                    "/Length ${page.jpeg.size} >>\nstream\n"
            )
            emit(page.jpeg)
            emit("\nendstream\nendobj\n")
        }

        val xref = position
        emit("xref\n0 ${offsets.size + 1}\n0000000000 65535 f \n")
        offsets.forEach { emit("%010d 00000 n \n".format(java.util.Locale.ROOT, it)) }
        emit("trailer\n<< /Size ${offsets.size + 1} /Root 1 0 R >>\nstartxref\n$xref\n%%EOF\n")
        out.flush()
    }
}
