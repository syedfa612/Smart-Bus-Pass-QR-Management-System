package com.smartbus;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.BinaryBitmap;
import com.google.zxing.MultiFormatReader;
import com.google.zxing.client.j2se.BufferedImageLuminanceSource;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeWriter;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class QrService {
    private static final Pattern PASS_PATTERN = Pattern.compile("PASS=([^|]+)");

    public Path generate(Database.Pass pass) throws Exception {
        Files.createDirectories(Path.of("demo-output"));
        String payload = "SMARTBUS|PASS=" + pass.code() + "|STUDENT=" + pass.studentName()
                + "|ROUTE=" + pass.routeName() + "|VALID=" + pass.validUntil();
        Path output = Path.of("demo-output", pass.code() + "-qr.png");
        BitMatrix matrix = new QRCodeWriter().encode(payload, BarcodeFormat.QR_CODE, 360, 360);
        MatrixToImageWriter.writeToPath(matrix, "PNG", output);
        return output;
    }

    public String scan(File image) throws Exception {
        BufferedImage bufferedImage = ImageIO.read(image);
        if (bufferedImage == null) {
            throw new IllegalArgumentException("The selected file is not an image.");
        }
        BinaryBitmap bitmap = new BinaryBitmap(new HybridBinarizer(new BufferedImageLuminanceSource(bufferedImage)));
        String payload = new MultiFormatReader().decode(bitmap).getText();
        Matcher matcher = PASS_PATTERN.matcher(payload);
        if (!matcher.find()) {
            throw new IllegalArgumentException("This QR code is not a Smart Bus pass.");
        }
        return matcher.group(1);
    }
}
