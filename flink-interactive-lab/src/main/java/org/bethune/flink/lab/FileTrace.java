package org.bethune.flink.lab;

import java.io.IOException;
import java.io.Serializable;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;

/** 算子内打点。路径随函数一起序列化，避免 child-first 类加载器拆开静态字段。 */
public final class FileTrace implements Serializable {
    private final String path;

    public FileTrace(Path path) {
        this.path = path == null ? null : path.toAbsolutePath().toString();
    }

    public static FileTrace stdoutOnly() {
        return new FileTrace(null);
    }

    public void log(String line) {
        System.out.println(line);
        System.out.flush();
        if (path == null) {
            return;
        }
        try {
            synchronized (FileTrace.class) {
                Files.writeString(
                        Path.of(path),
                        line + System.lineSeparator(),
                        StandardCharsets.UTF_8,
                        StandardOpenOption.CREATE,
                        StandardOpenOption.APPEND);
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
