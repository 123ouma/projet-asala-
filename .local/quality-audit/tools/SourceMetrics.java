import com.sun.source.tree.*;
import com.sun.source.util.*;
import java.nio.file.*;
import java.util.*;
import javax.tools.*;

class SourceMetrics {
  public static void main(String[] args) throws Exception {
    var compiler = ToolProvider.getSystemJavaCompiler();
    try (var manager = compiler.getStandardFileManager(null, null, java.nio.charset.StandardCharsets.UTF_8)) {
      List<Path> files;
      try (var paths = Files.walk(Path.of("src/main/java"))) {
        files = paths.filter(p -> p.toString().endsWith(".java")).sorted().toList();
      }
      var task = (JavacTask) compiler.getTask(null, manager, null, List.of("-proc:none"), null, manager.getJavaFileObjectsFromPaths(files));
      var trees = Trees.instance(task);
      for (var unit : task.parse()) {
        String file = Path.of(unit.getSourceFile().toUri()).toString().replace('\\','/');
        var positions = trees.getSourcePositions();
        new TreeScanner<Void, String>() {
          public Void visitClass(ClassTree node, String outer) {
            String name = (outer == null ? "" : outer + ".") + node.getSimpleName();
            boolean injected = node.getModifiers().getAnnotations().stream().anyMatch(a -> a.getAnnotationType().toString().endsWith("RequiredArgsConstructor"));
            if (injected) {
              var deps = node.getMembers().stream().filter(m -> m instanceof VariableTree).map(m -> (VariableTree)m)
                .filter(v -> v.getModifiers().getFlags().contains(javax.lang.model.element.Modifier.FINAL) && !v.getModifiers().getFlags().contains(javax.lang.model.element.Modifier.STATIC))
                .map(v -> v.getType().toString()).toList();
              System.out.println("INJECTED\t"+file+"\t"+name+"\t"+deps.size()+"\t"+String.join(",",deps));
            }
            return super.visitClass(node, name);
          }
          public Void visitMethod(MethodTree node, String owner) {
            if (node.getBody() != null) {
              long start = unit.getLineMap().getLineNumber(positions.getStartPosition(unit,node));
              long end = unit.getLineMap().getLineNumber(positions.getEndPosition(unit,node)-1);
              System.out.println("METHOD\t"+file+"\t"+owner+"\t"+node.getName()+"\t"+start+"\t"+end+"\t"+(end-start+1));
            }
            return super.visitMethod(node, owner);
          }
        }.scan(unit, null);
      }
    }
  }
}
