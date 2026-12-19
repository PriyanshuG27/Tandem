import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { curriculum } from './curriculum.mjs'
import { extraExamples, extraTrace } from './public/extra-traces.js'

// Compile all published C++17 solutions in separate namespaces, then compare
// the executable teaching traces against their actual reference solutions.
const preamble = `#include <bits/stdc++.h>
using namespace std;
struct ListNode { int val; ListNode* next; ListNode(int v=0,ListNode* p=nullptr):val(v),next(p){} };
struct TreeNode { int val; TreeNode *left,*right; TreeNode(int v=0,TreeNode* l=nullptr,TreeNode* r=nullptr):val(v),left(l),right(r){} };
struct Node { int val; Node *left=nullptr,*right=nullptr,*next=nullptr,*random=nullptr; vector<Node*> children,neighbors; Node(int v=0):val(v){} Node(int v,vector<Node*> n):val(v),neighbors(n){} };
struct Employee { int id,importance; vector<int> subordinates; };
int guess(int) { return 0; }
`
const lessons = curriculum(true)
const solutions = Object.entries(lessons)
  .map(
    ([id, lesson]) =>
      `namespace lc${id} {\n#line 1 "LC-${id}"\n${lesson[4]}\n}`,
  )
  .join('\n')
const methods = {
  15: 'threeSum',
  26: 'removeDuplicates',
  27: 'removeElement',
  33: 'search',
  41: 'firstMissingPositive',
  62: 'uniquePaths',
  63: 'uniquePathsWithObstacles',
  64: 'minPathSum',
  70: 'climbStairs',
  72: 'minDistance',
  80: 'removeDuplicates',
  91: 'numDecodings',
  120: 'minimumTotal',
  153: 'findMin',
  169: 'majorityElement',
  189: 'rotate',
  200: 'numIslands',
  213: 'rob',
  217: 'containsDuplicate',
  219: 'containsNearbyDuplicate',
  221: 'maximalSquare',
  242: 'isAnagram',
  279: 'numSquares',
  349: 'intersection',
  350: 'intersect',
  377: 'combinationSum4',
  416: 'canPartition',
  494: 'findTargetSumWays',
  509: 'fib',
  516: 'longestPalindromeSubseq',
  540: 'singleNonDuplicate',
  695: 'maxAreaOfIsland',
  724: 'pivotIndex',
  733: 'floodFill',
  746: 'minCostClimbingStairs',
  994: 'orangesRotting',
  1137: 'tribonacci',
  1143: 'longestCommonSubsequence',
  1277: 'countSquares',
}
const scalar = [70, 279, 509, 1137],
  strings = [91, 516],
  stringPairs = [72, 1143, 242],
  pairs = [349, 350],
  grids = [63, 64, 120, 200, 221, 695, 733, 994, 1277],
  parameter = [27, 33, 189, 219, 377, 494]
const values = (a, chars = false) =>
  Array.isArray(a)
    ? '{' + a.map((x) => values(x, chars)).join(',') + '}'
    : chars
      ? `'${a}'`
      : JSON.stringify(a)
const cases = Object.entries(extraExamples)
  .map(([key, [raw, k]]) => {
    const id = Number(key),
      a = JSON.parse(raw),
      expected = extraTrace(id, raw, k).result,
      method = `lc${id}::Solution().${methods[id]}`,
      check = `cerr << "Mismatch in LC ${id}\\n"; return 1;`
    let setup = '',
      args = 'a',
      result
    if (scalar.includes(id) || strings.includes(id)) args = values(a)
    else if (id === 62 || stringPairs.includes(id))
      args = a.map((x) => values(x)).join(',')
    else if (pairs.includes(id)) {
      setup = `vector<int> a=${values(a[0])}, b=${values(a[1])};`
      args = 'a,b'
    } else if (grids.includes(id)) {
      const chars = [200, 221].includes(id)
      setup = `vector<vector<${chars ? 'char' : 'int'}>> a=${values(a, chars)};`
      if (id === 733) args = `a,0,0,${k}`
    } else {
      setup = `vector<int> a=${values(a)};`
      if (parameter.includes(id)) args += `,${k}`
    }
    const call = `${method}(${args})`
    if (id === 189) {
      setup += `${call};`
      result = 'a'
    } else {
      setup += `auto result=${call};`
      result = 'result'
    }
    if (Array.isArray(expected)) {
      const type = Array.isArray(expected[0])
        ? 'vector<vector<int>>'
        : 'vector<int>'
      setup += `${type} expected=${values(expected)};`
      if ([15, 349, 350].includes(id))
        setup += `sort(${result}.begin(),${result}.end());sort(expected.begin(),expected.end());`
      return `{${setup}if(${result}!=expected){${check}}}`
    }
    return `{${setup}if(${result}!=${values(expected)}){${check}}}`
  })
  .join('\n')
fs.mkdirSync('dist', { recursive: true })
const source = path.resolve('dist', 'verify-lessons.cpp'),
  binary = path.resolve(
    'dist',
    os.platform() === 'win32' ? 'verify-lessons.exe' : 'verify-lessons',
  )
fs.writeFileSync(
  source,
  preamble +
    solutions +
    '\n#line 1 "checks"\nint main(){\n' +
    cases +
    '\nreturn 0;\n}\n',
)
const compiler = process.env.CXX || 'g++'
const compiled = spawnSync(
  compiler,
  ['-std=c++17', '-O0', source, '-o', binary],
  { stdio: 'inherit' },
)
if (compiled.error) throw compiled.error
if (compiled.status !== 0) process.exit(compiled.status ?? 1)
const ran = spawnSync(binary, [], { stdio: 'inherit' })
if (ran.error) throw ran.error
if (ran.status !== 0) process.exit(ran.status ?? 1)
console.log(
  `${Object.keys(lessons).length} C++17 solutions compiled; ${Object.keys(extraExamples).length} executable traces matched their C++ reference results.`,
)
