package dev.islamzaoui.nyxscanner

import dev.islamzaoui.nyxscanner.scan.JpegPage
import dev.islamzaoui.nyxscanner.scan.PdfWriter
import dev.islamzaoui.nyxscanner.scan.Quad
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.ByteArrayOutputStream

class ScanTest {
    @Test
    fun ordersCornersClockwiseFromTopLeft() {
        val shuffled = floatArrayOf(0.9f, 0.8f, 0.1f, 0.2f, 0.2f, 0.9f, 0.8f, 0.1f)
        val ordered = floatArrayOf(0.1f, 0.2f, 0.8f, 0.1f, 0.9f, 0.8f, 0.2f, 0.9f)
        assertArrayEquals(ordered, Quad.order(shuffled), 0f)
    }

    @Test
    fun sizesTheFlattenedPageFromItsLongestEdges() {
        assertEquals(100 to 200, Quad.outputSize(Quad.FULL, 100, 200))
    }

    @Test
    fun writesAPdfWhoseCrossReferencesPointAtItsObjects() {
        val out = ByteArrayOutputStream()
        val page = JpegPage(byteArrayOf(-1, -40, -1, -39), 100, 200)
        PdfWriter.write(out, listOf(page, page))
        val text = out.toByteArray().toString(Charsets.ISO_8859_1)

        assertTrue(text.startsWith("%PDF-1.4"))
        assertTrue(text.contains("/Count 2"))
        assertTrue(text.contains("/MediaBox [0 0 595 1190]"))
        val xref = text.substringAfter("startxref\n").substringBefore('\n').toInt()
        assertEquals(xref, text.indexOf("xref\n0 9"))
        val offsets = Regex("(\\d{10}) 00000 n").findAll(text).map { it.groupValues[1].toInt() }.toList()
        offsets.forEachIndexed { index, offset ->
            assertTrue(text.substring(offset).startsWith("${index + 1} 0 obj"))
        }
    }
}
