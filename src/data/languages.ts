export type LanguageCategory =
  | 'all'
  | 'web'
  | 'systems'
  | 'scripting'
  | 'jvm_dotnet'
  | 'functional'
  | 'data_science'
  | 'mobile'
  | 'shell_devops'
  | 'database'
  | 'classic_other';

export type RuntimeMode = 'native' | 'browser' | 'cloud';

export interface LanguageSpec {
  id: string;
  name: string;
  nameAr: string;
  ext: string;
  prism: string;
  category: Exclude<LanguageCategory, 'all'>;
  runtime: RuntimeMode;
  runtimeLabel: string;
  defaultCode: string;
  sampleStdin?: string;
}

export const CATEGORY_LABELS: Record<LanguageCategory, string> = {
  all: 'الكل (70)',
  web: 'الويب والواجهات',
  systems: 'برمجة الأنظمة',
  scripting: 'السكريبتات والأتمتة',
  jvm_dotnet: 'بيئات JVM و .NET',
  functional: 'البرمجة الوظيفية',
  data_science: 'البيانات والذكاء',
  mobile: 'تطبيقات الجوال',
  shell_devops: 'الطرفية والتشغيل',
  database: 'الاستعلام والبيانات',
  classic_other: 'لغات كلاسيكية ومتخصصة',
};

export const LANGUAGES: LanguageSpec[] = [
  // 1. Python
  {
    id: 'python',
    name: 'Python',
    nameAr: 'بايثون',
    ext: 'py',
    prism: 'python',
    category: 'scripting',
    runtime: 'native',
    runtimeLabel: 'Python 3 المحلي',
    defaultCode: `def analyze_scores(scores):
    avg = sum(scores) / len(scores)
    top = max(scores)
    return avg, top

data = [88, 94, 79, 97, 85, 91]
average, highest = analyze_scores(data)
print(f"عدد الدرجات: {len(data)}")
print(f"المتوسط الحسابي: {average:.2f}")
print(f"أعلى درجة: {highest}")
`,
  },
  // 2. JavaScript
  {
    id: 'javascript',
    name: 'JavaScript',
    nameAr: 'جافاسكريبت',
    ext: 'js',
    prism: 'javascript',
    category: 'web',
    runtime: 'native',
    runtimeLabel: 'Node.js المحلي',
    defaultCode: `const tasks = [
  { title: "تهيئة الخادم", ms: 42 },
  { title: "تحليل البيانات", ms: 118 },
  { title: "تصدير التقرير", ms: 64 },
];

const totalMs = tasks.reduce((acc, item) => acc + item.ms, 0);
console.log("قائمة المهام المنفذة:");
tasks.forEach((t, idx) => console.log(\`\${idx + 1}. \${t.title} -> \${t.ms}ms\`));
console.log("الزمن الكلي:", totalMs + "ms");
`,
  },
  // 3. TypeScript
  {
    id: 'typescript',
    name: 'TypeScript',
    nameAr: 'تايب سكريبت',
    ext: 'ts',
    prism: 'typescript',
    category: 'web',
    runtime: 'native',
    runtimeLabel: 'TSX المحلي',
    defaultCode: `interface Product {
  name: string;
  price: number;
  qty: number;
}

const cart: Product[] = [
  { name: "لوحة مفاتيح ميكانيكية", price: 320, qty: 1 },
  { name: "فأرة لاسلكية", price: 145, qty: 2 },
];

const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
console.log("تفاصيل الفاتورة:");
for (const item of cart) {
  console.log(\`- \${item.name}: \${item.qty} x \${item.price} = \${item.qty * item.price}\`);
}
console.log("الإجمالي:", total);
`,
  },
  // 4. C
  {
    id: 'c',
    name: 'C',
    nameAr: 'سي',
    ext: 'c',
    prism: 'c',
    category: 'systems',
    runtime: 'native',
    runtimeLabel: 'GCC المحلي',
    defaultCode: `#include <stdio.h>

long long factorial(int n) {
    long long res = 1;
    for (int i = 2; i <= n; i++) {
        res *= i;
    }
    return res;
}

int main() {
    printf("جدول المضروب (Factorial):\\n");
    for (int i = 1; i <= 7; i++) {
        printf("%d! = %lld\\n", i, factorial(i));
    }
    return 0;
}
`,
  },
  // 5. C++
  {
    id: 'cpp',
    name: 'C++',
    nameAr: 'سي بلس بلس',
    ext: 'cpp',
    prism: 'cpp',
    category: 'systems',
    runtime: 'native',
    runtimeLabel: 'G++ المحلي',
    defaultCode: `#include <iostream>
#include <vector>
#include <numeric>

int main() {
    std::vector<int> nums = {12, 25, 38, 44, 51};
    int sum = std::accumulate(nums.begin(), nums.end(), 0);
    std::cout << "العناصر: ";
    for (int n : nums) std::cout << n << " ";
    std::cout << "\\nالمجموع: " << sum << std::endl;
    return 0;
}
`,
  },
  // 6. Java
  {
    id: 'java',
    name: 'Java',
    nameAr: 'جافا',
    ext: 'java',
    prism: 'java',
    category: 'jvm_dotnet',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> numbers = Arrays.asList(10, 20, 30, 40, 50);
        int sum = numbers.stream().mapToInt(Integer::intValue).sum();
        System.out.println("القيم: " + numbers);
        System.out.println("المجموع: " + sum);
    }
}
`,
  },
  // 7. C#
  {
    id: 'csharp',
    name: 'C#',
    nameAr: 'سي شارب',
    ext: 'cs',
    prism: 'csharp',
    category: 'jvm_dotnet',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `using System;
using System.Linq;

class Program {
    static void Main() {
        int[] values = { 4, 9, 16, 25, 36 };
        var roots = values.Select(v => Math.Sqrt(v));
        Console.WriteLine("الجذور التربيعية: " + string.Join(", ", roots));
    }
}
`,
  },
  // 8. Go
  {
    id: 'go',
    name: 'Go',
    nameAr: 'جو',
    ext: 'go',
    prism: 'go',
    category: 'systems',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `package main

import "fmt"

func fibonacci(n int) []int {
    seq := make([]int, n)
    for i := 0; i < n; i++ {
        if i < 2 {
            seq[i] = i
        } else {
            seq[i] = seq[i-1] + seq[i-2]
        }
    }
    return seq
}

func main() {
    fmt.Println("متتالية فيبوناتشي:", fibonacci(10))
}
`,
  },
  // 9. Rust
  {
    id: 'rust',
    name: 'Rust',
    nameAr: 'رست',
    ext: 'rs',
    prism: 'rust',
    category: 'systems',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `fn main() {
    let primes: Vec<u32> = (2..30)
        .filter(|&n| (2..n).all(|d| n % d != 0))
        .collect();
    println!("الأعداد الأولية أقل من 30: {:?}", primes);
}
`,
  },
  // 10. PHP
  {
    id: 'php',
    name: 'PHP',
    nameAr: 'بي إتش بي',
    ext: 'php',
    prism: 'php',
    category: 'web',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `<?php
$users = [
    ["name" => "أحمد", "role" => "مطور"],
    ["name" => "سارة", "role" => "مصممة"],
];

foreach ($users as $u) {
    echo $u["name"] . " - " . $u["role"] . "\\n";
}
`,
  },
  // 11. Ruby
  {
    id: 'ruby',
    name: 'Ruby',
    nameAr: 'روبي',
    ext: 'rb',
    prism: 'ruby',
    category: 'scripting',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `words = %w[ruby python rust swift kotlin]
sorted = words.sort_by(&:length)
puts "مرتبة حسب الطول: #{sorted.join(' -> ')}"
`,
  },
  // 12. Swift
  {
    id: 'swift',
    name: 'Swift',
    nameAr: 'سويفت',
    ext: 'swift',
    prism: 'swift',
    category: 'mobile',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `struct City {
    let name: String
    let tempC: Double
}

let cities = [City(name: "الرياض", tempC: 34.5), City(name: "القاهرة", tempC: 29.0)]
for city in cities {
    let f = city.tempC * 9 / 5 + 32
    print("\\(city.name): \\(city.tempC)°C / \\(f)°F")
}
`,
  },
  // 13. Kotlin
  {
    id: 'kotlin',
    name: 'Kotlin',
    nameAr: 'كوتلن',
    ext: 'kt',
    prism: 'kotlin',
    category: 'mobile',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `data class Task(val title: String, val done: Boolean)

fun main() {
    val tasks = listOf(
        Task("تصميم الواجهة", true),
        Task("ربط قاعدة البيانات", false),
        Task("اختبار الأداء", true)
    )
    val completed = tasks.count { it.done }
    println("المهام المكتملة: $completed من أصل \${tasks.size}")
}
`,
  },
  // 14. Dart
  {
    id: 'dart',
    name: 'Dart',
    nameAr: 'دارت',
    ext: 'dart',
    prism: 'dart',
    category: 'mobile',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `void main() {
  final scores = {'خوارزميات': 95, 'قواعد بيانات': 89, 'شبكات': 92};
  final avg = scores.values.reduce((a, b) => a + b) / scores.length;
  print('المعدل العام: \${avg.toStringAsFixed(1)}%');
}
`,
  },
  // 15. Scala
  {
    id: 'scala',
    name: 'Scala',
    nameAr: 'سكالا',
    ext: 'scala',
    prism: 'scala',
    category: 'jvm_dotnet',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `object Main extends App {
  val nums = List(1, 2, 3, 4, 5)
  val squares = nums.map(n => n * n)
  println(s"المربعات: \${squares.mkString(", ")}")
}
`,
  },
  // 16. R
  {
    id: 'r',
    name: 'R',
    nameAr: 'آر الإحصائية',
    ext: 'r',
    prism: 'r',
    category: 'data_science',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `values <- c(18, 22, 25, 30, 27, 24)
cat("المتوسط:", mean(values), "\\n")
cat("الانحراف المعياري:", round(sd(values), 2), "\\n")
`,
  },
  // 17. Julia
  {
    id: 'julia',
    name: 'Julia',
    nameAr: 'جوليا',
    ext: 'jl',
    prism: 'julia',
    category: 'data_science',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `A = [1 2; 3 4]
B = [5 6; 7 8]
C = A * B
println("ناتج ضرب المصفوفتين:")
println(C)
`,
  },
  // 18. Perl
  {
    id: 'perl',
    name: 'Perl',
    nameAr: 'بيرل',
    ext: 'pl',
    prism: 'perl',
    category: 'scripting',
    runtime: 'native',
    runtimeLabel: 'Perl المحلي',
    defaultCode: `use strict;
use warnings;

my @langs = ("Perl", "Python", "Bash", "C");
print "اللغات المحلية المتاحة: " . join(" | ", @langs) . "\\n";
for my $i (1..5) {
    print "تربيع $i = " . ($i * $i) . "\\n";
}
`,
  },
  // 19. Lua
  {
    id: 'lua',
    name: 'Lua',
    nameAr: 'لوا',
    ext: 'lua',
    prism: 'lua',
    category: 'scripting',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `local inventory = { wood = 12, iron = 5, gold = 3 }
for k, v in pairs(inventory) do
  print(string.format("%s => %d", k, v))
end
`,
  },
  // 20. Bash
  {
    id: 'bash',
    name: 'Bash',
    nameAr: 'باش شيل',
    ext: 'sh',
    prism: 'bash',
    category: 'shell_devops',
    runtime: 'native',
    runtimeLabel: 'Bash المحلي',
    defaultCode: `#!/usr/bin/env bash
echo "تاريخ التنفيذ: $(date '+%Y-%m-%d %H:%M')"
for i in 1 2 3 4 5; do
  echo "خطوة رقم $i مكتملة"
done
`,
  },
  // 21. PowerShell
  {
    id: 'powershell',
    name: 'PowerShell',
    nameAr: 'باورشيل',
    ext: 'ps1',
    prism: 'powershell',
    category: 'shell_devops',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `$items = @(10, 25, 40, 55)
$total = ($items | Measure-Object -Sum).Sum
Write-Output "المجموع الكلي: $total"
`,
  },
  // 22. HTML5
  {
    id: 'html',
    name: 'HTML5',
    nameAr: 'إتش تي إم إل 5',
    ext: 'html',
    prism: 'markup',
    category: 'web',
    runtime: 'browser',
    runtimeLabel: 'معاينة المتصفح الحية',
    defaultCode: `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; padding: 24px; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 20px; max-width: 420px; }
    button { background: #10b981; color: #052e16; border: 0; padding: 8px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h2>معاينة تفاعلية مباشرة</h2>
    <p id="status">اضغط الزر لاختبار التفاعل والكونسل.</p>
    <button onclick="tick()">زيادة العداد</button>
  </div>
  <script>
    let count = 0;
    function tick() {
      count++;
      document.getElementById('status').textContent = 'عدد النقرات: ' + count;
      console.log('تم النقر:', count);
    }
    console.log('تم تحميل الصفحة بنجاح');
  </script>
</body>
</html>
`,
  },
  // 23. CSS3
  {
    id: 'css',
    name: 'CSS3',
    nameAr: 'سي إس إس 3',
    ext: 'css',
    prism: 'css',
    category: 'web',
    runtime: 'browser',
    runtimeLabel: 'معاينة المتصفح الحية',
    defaultCode: `.preview-box {
  background: linear-gradient(135deg, #0f172a, #1e293b);
  color: #f8fafc;
  padding: 28px;
  border-radius: 14px;
  border: 1px solid #334155;
  font-family: system-ui, sans-serif;
  text-align: center;
}

.preview-badge {
  display: inline-block;
  margin-top: 12px;
  padding: 6px 14px;
  background: #10b981;
  color: #022c22;
  border-radius: 8px;
  font-weight: 700;
}
`,
  },
  // 24. SQL
  {
    id: 'sql',
    name: 'SQL',
    nameAr: 'إس كيو إل',
    ext: 'sql',
    prism: 'sql',
    category: 'database',
    runtime: 'cloud',
    runtimeLabel: 'محرك SQL السحابي',
    defaultCode: `CREATE TABLE employees (id INT, name TEXT, department TEXT, salary INT);
INSERT INTO employees VALUES
  (1, 'خالد المنصور', 'الهندسة', 14500),
  (2, 'نورة العتيبي', 'التصميم', 12800),
  (3, 'طارق حسن', 'الهندسة', 15200);

SELECT department, COUNT(*) AS staff_count, AVG(salary) AS avg_salary
FROM employees
GROUP BY department;
`,
  },
  // 25. GraphQL
  {
    id: 'graphql',
    name: 'GraphQL',
    nameAr: 'جراف كيو إل',
    ext: 'graphql',
    prism: 'graphql',
    category: 'database',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `type Project {
  id: ID!
  name: String!
  stars: Int!
}

query GetTopProjects {
  projects(limit: 3) {
    id
    name
    stars
  }
}
`,
  },
  // 26. Haskell
  {
    id: 'haskell',
    name: 'Haskell',
    nameAr: 'هاسكل',
    ext: 'hs',
    prism: 'haskell',
    category: 'functional',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `quicksort :: (Ord a) => [a] -> [a]
quicksort [] = []
quicksort (x:xs) =
  quicksort [a | a <- xs, a <= x] ++ [x] ++ quicksort [a | a <- xs, a > x]

main :: IO ()
main = print (quicksort [34, 7, 23, 32, 5, 62])
`,
  },
  // 27. Elixir
  {
    id: 'elixir',
    name: 'Elixir',
    nameAr: 'إليكسير',
    ext: 'ex',
    prism: 'elixir',
    category: 'functional',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `result =
  1..10
  |> Enum.filter(&(rem(&1, 2) == 0))
  |> Enum.map(&(&1 * &1))
  |> Enum.sum()

IO.puts("مجموع مربعات الأعداد الزوجية: #{result}")
`,
  },
  // 28. Erlang
  {
    id: 'erlang',
    name: 'Erlang',
    nameAr: 'إيرلانج',
    ext: 'erl',
    prism: 'erlang',
    category: 'functional',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `-module(main).
-export([start/0]).

start() ->
    List = [2, 4, 6, 8],
    Sum = lists:sum(List),
    io:format("المجموع: ~p~n", [Sum]).
`,
  },
  // 29. Clojure
  {
    id: 'clojure',
    name: 'Clojure',
    nameAr: 'كلوجر',
    ext: 'clj',
    prism: 'clojure',
    category: 'functional',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `(def nums [3 6 9 12 15])
(println "المتوسط:" (/ (reduce + nums) (count nums)))
`,
  },
  // 30. F#
  {
    id: 'fsharp',
    name: 'F#',
    nameAr: 'إف شارب',
    ext: 'fs',
    prism: 'fsharp',
    category: 'jvm_dotnet',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `let squares = [1..6] |> List.map (fun x -> x * x)
printfn "المربعات: %A" squares
`,
  },
  // 31. OCaml
  {
    id: 'ocaml',
    name: 'OCaml',
    nameAr: 'أو كامل',
    ext: 'ml',
    prism: 'ocaml',
    category: 'functional',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `let rec fib n = if n <= 1 then n else fib (n - 1) + fib (n - 2)
let () = Printf.printf "fib(10) = %d\\n" (fib 10)
`,
  },
  // 32. Zig
  {
    id: 'zig',
    name: 'Zig',
    nameAr: 'زيج',
    ext: 'zig',
    prism: 'zig',
    category: 'systems',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `const std = @import("std");

pub fn main() !void {
    const stdout = std.io.getStdOut().writer();
    const sum: i32 = 15 + 27;
    try stdout.print("النتيجة في Zig: {d}\\n", .{sum});
}
`,
  },
  // 33. Nim
  {
    id: 'nim',
    name: 'Nim',
    nameAr: 'نيم',
    ext: 'nim',
    prism: 'nim',
    category: 'systems',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `import sequtils, math

let nums = @[2, 4, 6, 8, 10]
echo "المجموع: ", sum(nums)
`,
  },
  // 34. Crystal
  {
    id: 'crystal',
    name: 'Crystal',
    nameAr: 'كريستال',
    ext: 'cr',
    prism: 'crystal',
    category: 'scripting',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `langs = ["Crystal", "Ruby", "Elixir"]
puts langs.map(&.upcase).join(" · ")
`,
  },
  // 35. V
  {
    id: 'vlang',
    name: 'V',
    nameAr: 'في لانج',
    ext: 'v',
    prism: 'v',
    category: 'systems',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `fn main() {
    nums := [10, 20, 30]
    println('عدد العناصر: \${nums.len}')
}
`,
  },
  // 36. D
  {
    id: 'dlang',
    name: 'D',
    nameAr: 'دي لانج',
    ext: 'd',
    prism: 'd',
    category: 'systems',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `import std.stdio;
import std.algorithm;

void main() {
    auto arr = [5, 10, 15, 20];
    writeln("المجموع: ", arr.sum);
}
`,
  },
  // 37. Solidity
  {
    id: 'solidity',
    name: 'Solidity',
    nameAr: 'سوليديتي',
    ext: 'sol',
    prism: 'solidity',
    category: 'classic_other',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Counter {
    uint256 public count = 0;

    function increment() public returns (uint256) {
        count += 1;
        return count;
    }
}
`,
  },
  // 38. Assembly (NASM)
  {
    id: 'nasm',
    name: 'Assembly (x86_64)',
    nameAr: 'أسمبلي x86_64',
    ext: 'asm',
    prism: 'nasm',
    category: 'systems',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `section .data
    msg db "Hello from x86_64 Assembly!", 10
    len equ $ - msg

section .text
    global _start
_start:
    mov rax, 1
    mov rdi, 1
    mov rsi, msg
    mov rdx, len
    syscall
    mov rax, 60
    xor rdi, rdi
    syscall
`,
  },
  // 39. Fortran
  {
    id: 'fortran',
    name: 'Fortran',
    nameAr: 'فورتران',
    ext: 'f90',
    prism: 'fortran',
    category: 'data_science',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `program stats
  implicit none
  real :: a = 12.5, b = 7.5
  print *, "المجموع =", a + b
end program stats
`,
  },
  // 40. COBOL
  {
    id: 'cobol',
    name: 'COBOL',
    nameAr: 'كوبول',
    ext: 'cob',
    prism: 'cobol',
    category: 'classic_other',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `       IDENTIFICATION DIVISION.
       PROGRAM-ID. PAYROLL.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 WS-SALARY PIC 9(5) VALUE 12500.
       PROCEDURE DIVISION.
           DISPLAY "SALARY AMOUNT: " WS-SALARY.
           STOP RUN.
`,
  },
  // 41. Pascal
  {
    id: 'pascal',
    name: 'Pascal',
    nameAr: 'باسكال',
    ext: 'pas',
    prism: 'pascal',
    category: 'classic_other',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `program SumNumbers;
var
  i, total: integer;
begin
  total := 0;
  for i := 1 to 10 do
    total := total + i;
  writeln('المجموع من 1 إلى 10 = ', total);
end.
`,
  },
  // 42. Ada
  {
    id: 'ada',
    name: 'Ada',
    nameAr: 'آدا',
    ext: 'adb',
    prism: 'ada',
    category: 'systems',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `with Ada.Text_IO; use Ada.Text_IO;

procedure Hello is
begin
   Put_Line ("Ada system check passed.");
end Hello;
`,
  },
  // 43. Prolog
  {
    id: 'prolog',
    name: 'Prolog',
    nameAr: 'برولوج',
    ext: 'plg',
    prism: 'prolog',
    category: 'classic_other',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `parent(ali, omar).
parent(omar, layla).
grandparent(X, Z) :- parent(X, Y), parent(Y, Z).

:- initialization(main).
main :-
    grandparent(ali, G),
    format('الحفيدة: ~w~n', [G]),
    halt.
`,
  },
  // 44. Common Lisp
  {
    id: 'lisp',
    name: 'Common Lisp',
    nameAr: 'كومون ليسب',
    ext: 'lisp',
    prism: 'lisp',
    category: 'functional',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `(defun square (x) (* x x))
(format t "مربعات الأعداد: ~a~%" (mapcar #'square '(1 2 3 4 5)))
`,
  },
  // 45. Scheme
  {
    id: 'scheme',
    name: 'Scheme',
    nameAr: 'سكيم',
    ext: 'scm',
    prism: 'scheme',
    category: 'functional',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `(define (fact n)
  (if (<= n 1) 1 (* n (fact (- n 1)))))

(display "6! = ")
(display (fact 6))
(newline)
`,
  },
  // 46. Racket
  {
    id: 'racket',
    name: 'Racket',
    nameAr: 'راكيت',
    ext: 'rkt',
    prism: 'racket',
    category: 'functional',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `#lang racket
(define nums '(10 20 30 40))
(printf "المجموع: ~a\n" (apply + nums))
`,
  },
  // 47. Groovy
  {
    id: 'groovy',
    name: 'Groovy',
    nameAr: 'جروفي',
    ext: 'groovy',
    prism: 'groovy',
    category: 'jvm_dotnet',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `def scores = [82, 91, 77, 95]
println "أعلى درجة: \${scores.max()}"
println "المتوسط: \${scores.sum() / scores.size()}"
`,
  },
  // 48. Objective-C
  {
    id: 'objectivec',
    name: 'Objective-C',
    nameAr: 'أوبجكتيف سي',
    ext: 'm',
    prism: 'objectivec',
    category: 'mobile',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `#import <Foundation/Foundation.h>

int main(int argc, const char * argv[]) {
    @autoreleasepool {
        NSArray *items = @[@"iOS", @"macOS", @"watchOS"];
        NSLog(@"Platforms: %@", [items componentsJoinedByString:@", "]);
    }
    return 0;
}
`,
  },
  // 49. Visual Basic .NET
  {
    id: 'vbnet',
    name: 'Visual Basic .NET',
    nameAr: 'فيجوال بيسك دوت نت',
    ext: 'vb',
    prism: 'vbnet',
    category: 'jvm_dotnet',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `Module Program
    Sub Main()
        Dim total As Integer = 0
        For i As Integer = 1 To 5
            total += i * 10
        Next
        Console.WriteLine("الإجمالي: " & total)
    End Sub
End Module
`,
  },
  // 50. MATLAB / Octave
  {
    id: 'matlab',
    name: 'MATLAB / Octave',
    nameAr: 'ماتلاب / أوكتاف',
    ext: 'mat.m',
    prism: 'matlab',
    category: 'data_science',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `x = [1, 2, 3, 4, 5];
y = x .^ 2;
disp("قيم y:");
disp(y);
`,
  },
  // 51. Tcl
  {
    id: 'tcl',
    name: 'Tcl',
    nameAr: 'تي سي إل',
    ext: 'tcl',
    prism: 'tcl',
    category: 'scripting',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `set sum 0
for {set i 1} {$i <= 5} {incr i} {
    incr sum $i
}
puts "Sum 1..5 = $sum"
`,
  },
  // 52. AWK
  {
    id: 'awk',
    name: 'AWK',
    nameAr: 'أوك (AWK)',
    ext: 'awk',
    prism: 'awk',
    category: 'shell_devops',
    runtime: 'native',
    runtimeLabel: 'AWK المحلي',
    sampleStdin: `Ali 90
Sara 96
Omar 84`,
    defaultCode: `BEGIN {
  print "تقرير الدرجات:"
}
{
  total += $2
  count++
  printf "%s -> %d\\n", $1, $2
}
END {
  if (count > 0) printf "المتوسط: %.2f\\n", total / count
}
`,
  },
  // 53. CoffeeScript
  {
    id: 'coffeescript',
    name: 'CoffeeScript',
    nameAr: 'كوفي سكريبت',
    ext: 'coffee',
    prism: 'coffeescript',
    category: 'web',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `square = (x) -> x * x
cubes = (square(n) * n for n in [1..4])
console.log "المكعبات:", cubes
`,
  },
  // 54. Elm
  {
    id: 'elm',
    name: 'Elm',
    nameAr: 'إلم',
    ext: 'elm',
    prism: 'elm',
    category: 'web',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `module Main exposing (main)
import Html exposing (text)

greet : String -> String
greet name = "مرحباً بك في Elm، " ++ name

main =
    text (greet "مطور الويب")
`,
  },
  // 55. PureScript
  {
    id: 'purescript',
    name: 'PureScript',
    nameAr: 'بيور سكريبت',
    ext: 'purs',
    prism: 'purescript',
    category: 'functional',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `module Main where
import Prelude
import Effect.Console (log)

main = log ("Sum: " <> show (1 + 2 + 3))
`,
  },
  // 56. Haxe
  {
    id: 'haxe',
    name: 'Haxe',
    nameAr: 'هاكس',
    ext: 'hx',
    prism: 'haxe',
    category: 'classic_other',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `class Main {
    static function main() {
        var nums = [2, 4, 6];
        trace("القيم: " + nums.join(", "));
    }
}
`,
  },
  // 57. Vala
  {
    id: 'vala',
    name: 'Vala',
    nameAr: 'فالا',
    ext: 'vala',
    prism: 'vala',
    category: 'systems',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `void main () {
    int[] arr = { 3, 6, 9 };
    foreach (int n in arr) {
        print ("Value: %d\\n", n);
    }
}
`,
  },
  // 58. Odin
  {
    id: 'odin',
    name: 'Odin',
    nameAr: 'أودين',
    ext: 'odin',
    prism: 'odin',
    category: 'systems',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `package main
import "core:fmt"

main :: proc() {
    fmt.println("Odin ready:", 40 + 2)
}
`,
  },
  // 59. Gleam
  {
    id: 'gleam',
    name: 'Gleam',
    nameAr: 'جليم',
    ext: 'gleam',
    prism: 'rust',
    category: 'functional',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `import gleam/io
import gleam/int

pub fn main() {
  let result = 7 * 6
  io.println("النتيجة: " <> int.to_string(result))
}
`,
  },
  // 60. Mojo
  {
    id: 'mojo',
    name: 'Mojo',
    nameAr: 'موجو',
    ext: 'mojo',
    prism: 'python',
    category: 'data_science',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `fn add(a: Int, b: Int) -> Int:
    return a + b

fn main():
    print("Mojo output:", add(18, 24))
`,
  },
  // 61. Verilog
  {
    id: 'verilog',
    name: 'Verilog',
    nameAr: 'فيريلوج',
    ext: 'v_hdl',
    prism: 'verilog',
    category: 'classic_other',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `module half_adder_tb;
  reg a, b;
  wire sum, carry;
  assign sum = a ^ b;
  assign carry = a & b;

  initial begin
    a = 1; b = 1; #1;
    $display("a=%b b=%b => sum=%b carry=%b", a, b, sum, carry);
  end
endmodule
`,
  },
  // 62. VHDL
  {
    id: 'vhdl',
    name: 'VHDL',
    nameAr: 'في إتش دي إل',
    ext: 'vhd',
    prism: 'vhdl',
    category: 'classic_other',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `entity and_gate is
  port (a, b : in bit; y : out bit);
end entity;

architecture rtl of and_gate is
begin
  y <= a and b;
end architecture;
`,
  },
  // 63. SVG
  {
    id: 'svg',
    name: 'SVG',
    nameAr: 'رسومات SVG',
    ext: 'svg',
    prism: 'markup',
    category: 'web',
    runtime: 'browser',
    runtimeLabel: 'معاينة المتصفح الحية',
    defaultCode: `<svg width="320" height="160" viewBox="0 0 320 160" xmlns="http://www.w3.org/2000/svg">
  <rect width="320" height="160" rx="14" fill="#0f172a" stroke="#334155" />
  <circle cx="80" cy="80" r="36" fill="#10b981" fill-opacity="0.2" stroke="#10b981" stroke-width="2" />
  <path d="M64 80 L76 92 L98 68" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
  <text x="135" y="76" fill="#f8fafc" font-family="sans-serif" font-size="16" font-weight="bold">SVG Live Render</text>
  <text x="135" y="98" fill="#94a3b8" font-family="monospace" font-size="12">320 x 160 px</text>
</svg>
`,
  },
  // 64. Markdown
  {
    id: 'markdown',
    name: 'Markdown',
    nameAr: 'ماركداون',
    ext: 'md',
    prism: 'markdown',
    category: 'web',
    runtime: 'browser',
    runtimeLabel: 'معاينة المتصفح الحية',
    defaultCode: `# تقرير تجربة الأداء

هذا مستند **Markdown** يتم تحويله ومعاينته فوراً.

## المزايا المختبرة
- دعم أكثر من 70 لغة برمجة
- تشغيل محلي وسحابي فوري
- كشف الأخطاء وتصحيحها تلقائياً

\`\`\`js
console.log("Hello Markdown!");
\`\`\`
`,
  },
  // 65. JSON
  {
    id: 'json',
    name: 'JSON',
    nameAr: 'جيسون (JSON)',
    ext: 'json',
    prism: 'json',
    category: 'database',
    runtime: 'browser',
    runtimeLabel: 'محقق المتصفح الفوري',
    defaultCode: `{
  "workspace": "Polyglot Studio",
  "languagesSupported": 70,
  "features": ["Console", "Auto-Debug", "File Persistence"],
  "active": true
}
`,
  },
  // 66. YAML
  {
    id: 'yaml',
    name: 'YAML',
    nameAr: 'ياميل (YAML)',
    ext: 'yaml',
    prism: 'yaml',
    category: 'shell_devops',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `service: script-runner
version: 2.4
runtime:
  timeoutSeconds: 10
  memoryLimitMB: 256
languages:
  - python
  - typescript
  - rust
`,
  },
  // 67. XML
  {
    id: 'xml',
    name: 'XML',
    nameAr: 'إكس إم إل (XML)',
    ext: 'xml',
    prism: 'markup',
    category: 'database',
    runtime: 'browser',
    runtimeLabel: 'محقق المتصفح الفوري',
    defaultCode: `<?xml version="1.0" encoding="UTF-8"?>
<catalog>
  <script id="101" language="python">
    <title>تحليل البيانات</title>
    <status>ready</status>
  </script>
</catalog>
`,
  },
  // 68. Regex
  {
    id: 'regex',
    name: 'Regex',
    nameAr: 'التعابير النمطية',
    ext: 'regex',
    prism: 'regex',
    category: 'scripting',
    runtime: 'browser',
    runtimeLabel: 'مختبر التعابير الفوري',
    sampleStdin: `تواصل عبر dev@polyglot.io أو admin@studio.org ورقم 2026`,
    defaultCode: `[\\w.-]+@[\\w.-]+\\.[a-zA-Z]{2,}`,
  },
  // 69. Batch
  {
    id: 'batch',
    name: 'Windows Batch',
    nameAr: 'باتش ويندوز',
    ext: 'bat',
    prism: 'batch',
    category: 'shell_devops',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `@echo off
set APP_NAME=PolyglotRunner
echo Starting %APP_NAME%...
for %%i in (1 2 3) do echo Task %%i completed
`,
  },
  // 70. Smalltalk
  {
    id: 'smalltalk',
    name: 'Smalltalk',
    nameAr: 'سمول توك',
    ext: 'st',
    prism: 'smalltalk',
    category: 'classic_other',
    runtime: 'cloud',
    runtimeLabel: 'المحرك السحابي',
    defaultCode: `| total |
total := (1 to: 5) inject: 0 into: [:sum :each | sum + each].
Transcript show: 'Sum 1..5 = ', total printString; cr.
`,
  },
];

export const LANGUAGE_MAP = Object.fromEntries(LANGUAGES.map((l) => [l.id, l]));
