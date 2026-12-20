#pragma once
#include <algorithm>
#include <array>
#include <bitset>
#include <cassert>
#include <cctype>
#include <climits>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <deque>
#include <functional>
#include <iomanip>
#include <iostream>
#include <limits>
#include <list>
#include <map>
#include <memory>
#include <numeric>
#include <queue>
#include <random>
#include <set>
#include <sstream>
#include <stack>
#include <string>
#include <tuple>
#include <type_traits>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>
using namespace std;

// Register live judge nodes so a checkpoint can include its actual links. The
// identifier is assigned once per object lifetime, even if an address is
// reused.
namespace structure {
enum class Kind { List, Tree, Generic };
struct Entry {
  const void *address;
  Kind kind;
  int id;
};
inline map<int, Entry> live;
inline unordered_map<const void *, int> ids;
inline int nextId = 0;
inline void add(const void *p, Kind kind) {
  int id = ++nextId;
  live.emplace(id, Entry{p, kind, id});
  ids[p] = id;
}
inline void remove(const void *p) {
  auto it = ids.find(p);
  if (it != ids.end()) {
    live.erase(it->second);
    ids.erase(it);
  }
}
inline int id(const void *p) {
  auto it = ids.find(p);
  return it == ids.end() ? 0 : it->second;
}
inline void reset() {
  live.clear();
  ids.clear();
  nextId = 0;
}
} // namespace structure
struct ListNode {
  int val;
  ListNode *next;
  ListNode(int v = 0, ListNode *p = nullptr) : val(v), next(p) {
    structure::add(this, structure::Kind::List);
  }
  ~ListNode() { structure::remove(this); }
};
struct TreeNode {
  int val;
  TreeNode *left, *right;
  TreeNode(int v = 0, TreeNode *l = nullptr, TreeNode *r = nullptr)
      : val(v), left(l), right(r) {
    structure::add(this, structure::Kind::Tree);
  }
  ~TreeNode() { structure::remove(this); }
};
struct Node {
  int val;
  Node *left = nullptr, *right = nullptr, *next = nullptr, *random = nullptr;
  vector<Node *> children, neighbors;
  Node(int v = 0) : val(v) { structure::add(this, structure::Kind::Generic); }
  Node(int v, vector<Node *> c) : val(v), children(c), neighbors(c) {
    structure::add(this, structure::Kind::Generic);
  }
  ~Node() { structure::remove(this); }
};
struct Employee {
  int id, importance;
  vector<int> subordinates;
};
namespace engine {
struct Json {
  enum Kind { Null, Number, Bool, String, Array } kind = Null;
  double number = 0;
  string str;
  vector<Json> items;
  Json() = default;
  Json(double n) : kind(Number), number(n) {}
  Json(bool n) : kind(Bool), number(n) {}
  Json(const string &s) : kind(String), str(s) {}
  Json(const char *s) : Json(string(s)) {}
  Json(vector<Json> a) : kind(Array), items(move(a)) {}
  const Json &operator[](size_t i) const {
    if (kind != Array || i >= items.size())
      abort();
    return items[i];
  }
};
inline string quote(const string &s) {
  string out = "\"";
  for (unsigned char c : s) {
    if (c == '"' || c == '\\') {
      out += '\\';
      out += c;
    } else if (c == '\n')
      out += "\\n";
    else if (c == '\r')
      out += "\\r";
    else if (c == '\t')
      out += "\\t";
    else if (c < 32) {
      const char *hex = "0123456789abcdef";
      out += "\\u00";
      out += hex[c >> 4];
      out += hex[c & 15];
    } else
      out += c;
  }
  return out + '"';
}
inline string dump(const Json &j) {
  switch (j.kind) {
  case Json::Null:
    return "null";
  case Json::Bool:
    return j.number ? "true" : "false";
  case Json::String:
    return quote(j.str);
  case Json::Number: {
    if (!isfinite(j.number))
      return "null";
    ostringstream out;
    out << setprecision(16) << j.number;
    return out.str();
  }
  case Json::Array: {
    string out = "[";
    for (const auto &x : j.items) {
      if (out.size() > 1)
        out += ',';
      out += dump(x);
    }
    return out + ']';
  }
  }
  return "null";
}
class Parser {
  const char *p;
  void skip() {
    while (isspace((unsigned char)*p))
      ++p;
  }
  string stringValue() {
    ++p;
    string s;
    while (*p && *p != '"') {
      char c = *p++;
      if (c == '\\') {
        c = *p++;
        if (c == 'n')
          c = '\n';
        else if (c == 'r')
          c = '\r';
        else if (c == 't')
          c = '\t';
        else if (c == 'b')
          c = '\b';
        else if (c == 'f')
          c = '\f';
        else if (c == 'u') {
          int v = 0;
          for (int i = 0; i < 4; i++) {
            char h = *p++;
            v = v * 16 + (h <= '9' ? h - '0' : tolower(h) - 'a' + 10);
          }
          if (v > 127)
            abort();
          c = char(v);
        }
      }
      s += c;
    }
    if (*p != '"')
      abort();
    ++p;
    return s;
  }

public:
  explicit Parser(const char *text) : p(text) {}
  Json read() {
    skip();
    if (*p == '"')
      return Json(stringValue());
    if (*p == '[') {
      ++p;
      skip();
      vector<Json> a;
      while (*p != ']') {
        a.push_back(read());
        skip();
        if (*p == ']')
          break;
        if (*p++ != ',')
          abort();
      }
      ++p;
      return Json(move(a));
    }
    if (strncmp(p, "null", 4) == 0) {
      p += 4;
      return {};
    };
    if (strncmp(p, "true", 4) == 0) {
      p += 4;
      return Json(true);
    };
    if (strncmp(p, "false", 5) == 0) {
      p += 5;
      return Json(false);
    };
    char *end = nullptr;
    double n = strtod(p, &end);
    if (p == end || !isfinite(n))
      abort();
    p = end;
    return Json(n);
  }
};
inline int integer(const Json &j) {
  if (j.kind != Json::Number || j.number < INT_MIN || j.number > INT_MAX ||
      trunc(j.number) != j.number)
    abort();
  return int(j.number);
}
inline ListNode *listInput(const Json &j) {
  ListNode dummy;
  auto tail = &dummy;
  if (j.kind == Json::Null)
    return nullptr;
  for (auto &item : j.items) {
    tail->next = new ListNode(integer(item));
    tail = tail->next;
  }
  return dummy.next;
}
template <class T> T *treeInput(const Json &j) {
  if (j.kind == Json::Null || j.items.empty() || j[0].kind == Json::Null)
    return nullptr;
  auto root = new T(integer(j[0]));
  queue<T *> q;
  q.push(root);
  size_t i = 1;
  while (!q.empty() && i < j.items.size()) {
    auto p = q.front();
    q.pop();
    if (j[i].kind != Json::Null) {
      p->left = new T(integer(j[i]));
      q.push(p->left);
    }
    ++i;
    if (i < j.items.size()) {
      if (j[i].kind != Json::Null) {
        p->right = new T(integer(j[i]));
        q.push(p->right);
      }
      ++i;
    }
  }
  return root;
}
inline TreeNode *find(TreeNode *r, int value) {
  if (!r || r->val == value)
    return r;
  auto p = find(r->left, value);
  return p ? p : find(r->right, value);
}
inline ListNode *find(ListNode *r, int value) {
  for (int i = 0; r && i < 1000; i++, r = r->next)
    if (r->val == value)
      return r;
  return nullptr;
}
inline ListNode *tail(ListNode *r) {
  if (!r)
    return nullptr;
  while (r->next)
    r = r->next;
  return r;
}
inline ListNode *at(ListNode *r, int i) {
  while (r && i-- > 0)
    r = r->next;
  return r;
}
inline Node *graphInput(const Json &j) {
  vector<Node *> n;
  for (size_t i = 0; i < j.items.size(); i++)
    n.push_back(new Node(i + 1));
  for (size_t i = 0; i < n.size(); i++)
    for (const auto &v : j[i].items) {
      int k = integer(v);
      if (k < 1 || size_t(k) > n.size())
        abort();
      n[i]->neighbors.push_back(n[k - 1]);
    }
  return n.empty() ? nullptr : n[0];
}
inline Node *randomInput(const Json &j) {
  vector<Node *> n;
  for (auto &v : j.items)
    n.push_back(new Node(integer(v[0])));
  for (size_t i = 0; i < n.size(); i++) {
    if (i + 1 < n.size())
      n[i]->next = n[i + 1];
    auto &k = j[i][1];
    if (k.kind != Json::Null) {
      int x = integer(k);
      if (x < 0 || size_t(x) >= n.size())
        abort();
      n[i]->random = n[x];
    }
  }
  return n.empty() ? nullptr : n[0];
}
inline Node *naryInput(const Json &j) {
  if (j.items.empty())
    return nullptr;
  auto r = new Node(integer(j[0]));
  for (size_t i = 1; i < j.items.size(); i++)
    r->children.push_back(naryInput(j[i]));
  return r;
}
inline int secret = 0;

template <class T> struct IsVector : false_type {};
template <class T, class A> struct IsVector<vector<T, A>> : true_type {
  using Element = T;
};
template <class T> T decode(const Json &j) {
  if constexpr (is_same_v<T, string>) {
    if (j.kind != Json::String)
      abort();
    return j.str;
  } else if constexpr (is_same_v<T, char>) {
    if (j.kind != Json::String || j.str.size() != 1)
      abort();
    return j.str[0];
  } else if constexpr (is_same_v<T, bool>) {
    if (j.kind != Json::Bool && j.kind != Json::Number)
      abort();
    return j.number != 0;
  } else if constexpr (is_arithmetic_v<T>) {
    if (j.kind != Json::Number ||
        j.number < static_cast<long double>(numeric_limits<T>::lowest()) ||
        j.number > static_cast<long double>(numeric_limits<T>::max()) ||
        (is_integral_v<T> && trunc(j.number) != j.number))
      abort();
    return static_cast<T>(j.number);
  } else if constexpr (is_same_v<T, ListNode *>)
    return listInput(j);
  else if constexpr (is_same_v<T, TreeNode *>)
    return treeInput<TreeNode>(j);
  else if constexpr (is_same_v<T, Employee *>) {
    return new Employee{integer(j[0]), integer(j[1]),
                        decode<vector<int>>(j[2])};
  } else if constexpr (IsVector<T>::value) {
    using E = typename IsVector<T>::Element;
    T result;
    if constexpr (is_same_v<E, char>) {
      if (j.kind == Json::String) {
        for (char c : j.str)
          result.push_back(c);
        return result;
      }
    }
    if (j.kind != Json::Array)
      abort();
    for (auto &item : j.items)
      result.push_back(decode<E>(item));
    return result;
  } else {
    static_assert(!sizeof(T), "unsupported input type");
  }
}
template <class T, class = void> struct Iterable : false_type {};
template <class T>
struct Iterable<T, void_t<decltype(begin(declval<const T &>())),
                          decltype(end(declval<const T &>()))>> : true_type {};
template <class T> struct Pair : false_type {};
template <class A, class B> struct Pair<pair<A, B>> : true_type {};
template <class T> struct Adapter : false_type {};
template <class T, class C> struct Adapter<queue<T, C>> : true_type {};
template <class T, class C> struct Adapter<stack<T, C>> : true_type {};
template <class T, class C, class Compare>
struct Adapter<priority_queue<T, C, Compare>> : true_type {};
template <class T, class = void> struct Front : false_type {};
template <class T>
struct Front<T, void_t<decltype(declval<T>().front())>> : true_type {};
inline string pointerName(const void *p) {
  if (!p)
    return "null";
  int id = structure::id(p);
  return id ? "node#" + to_string(id) : "unregistered node";
}
// A bounded structural snapshot uses stable node identifiers and typed edges.
// It reads only registered, still-live objects; no pointer traversal is needed.
inline Json structureSnapshot() {
  vector<Json> nodes;
  size_t edgeCount = 0;
  for (const auto &[id, entry] : structure::live) {
    if (nodes.size() >= 100)
      break;
    vector<Json> edges;
    auto link = [&](const char *label, const void *target) {
      int other = structure::id(target);
      if (other && edgeCount < 600) {
        edges.emplace_back(vector<Json>{Json(label), Json(double(other))});
        ++edgeCount;
      }
    };
    int val = 0;
    const char *kind = "node";
    if (entry.kind == structure::Kind::List) {
      auto p = static_cast<const ListNode *>(entry.address);
      kind = "list";
      val = p->val;
      link("next", p->next);
    } else if (entry.kind == structure::Kind::Tree) {
      auto p = static_cast<const TreeNode *>(entry.address);
      kind = "tree";
      val = p->val;
      link("left", p->left);
      link("right", p->right);
    } else {
      auto p = static_cast<const Node *>(entry.address);
      val = p->val;
      link("left", p->left);
      link("right", p->right);
      link("next", p->next);
      link("random", p->random);
      for (auto child : p->children)
        link("child", child);
      for (auto neighbor : p->neighbors)
        link("neighbor", neighbor);
    }
    nodes.emplace_back(vector<Json>{Json(double(id)), Json(kind),
                                    Json(double(val)), Json(move(edges))});
  }
  return Json(
      vector<Json>{Json(move(nodes)), Json(double(structure::live.size()))});
}
struct CallEntry {
  const char *name;
  int line;
  int id;
};
inline vector<CallEntry> calls;
inline int nextCallId = 0;
struct TraceScope {
  TraceScope(const char *name, int line) {
    calls.push_back({name, line, ++nextCallId});
  }
  ~TraceScope() { calls.pop_back(); }
};
inline Json callSnapshot() {
  vector<Json> out;
  size_t start = calls.size() > 16 ? calls.size() - 16 : 0;
  for (size_t i = start; i < calls.size(); ++i) {
    const auto &c = calls[i];
    out.emplace_back(
        vector<Json>{Json(c.name), Json(double(c.line)), Json(double(c.id))});
  }
  return Json(move(out));
}
template <class T> struct Bitset : false_type {};
template <size_t N> struct Bitset<bitset<N>> : true_type {};
inline bool tracing = true;
inline int depth = 0, limit = 24;
template <class T> Json value(const T &x) {
  using V = decay_t<T>;
  if constexpr (is_same_v<V, Json>)
    return x;
  else if constexpr (is_same_v<V, string>)
    return Json(x.substr(0, tracing ? 120 : 4096));
  else if constexpr (is_same_v<V, char>)
    return Json(string(1, x));
  else if constexpr (is_same_v<V, bool>)
    return Json(x);
  else if constexpr (is_arithmetic_v<V>)
    return Json(double(x));
  else if constexpr (is_array_v<T>) {
    if (depth > 3)
      return Json("â€¦");
    ++depth;
    vector<Json> a;
    int n = 0;
    for (const auto &item : x) {
      if (n++ >= limit) {
        a.emplace_back("â€¦");
        break;
      }
      a.push_back(value(item));
    }
    --depth;
    return Json(move(a));
  } else if constexpr (is_pointer_v<V>) {
    if (!x)
      return {};
    if constexpr (is_same_v<V, ListNode *>)
      return Json(vector<Json>{Json(pointerName(x)), Json("value"),
                               value(x->val), Json("next"),
                               x->next ? Json(pointerName(x->next)) : Json()});
    else if constexpr (is_same_v<V, TreeNode *>)
      return Json(vector<Json>{
          Json(pointerName(x)), Json("value"), value(x->val), Json("left"),
          x->left ? Json(pointerName(x->left)) : Json(), Json("right"),
          x->right ? Json(pointerName(x->right)) : Json()});
    else if constexpr (is_same_v<V, Node *>) {
      vector<Json> links{Json(pointerName(x)), Json("value"), value(x->val)};
      if (x->left || x->right) {
        links.emplace_back("left");
        links.emplace_back(pointerName(x->left));
        links.emplace_back("right");
        links.emplace_back(pointerName(x->right));
      }
      if (x->next || x->random) {
        links.emplace_back("next");
        links.emplace_back(pointerName(x->next));
        links.emplace_back("random");
        links.emplace_back(pointerName(x->random));
      }
      for (auto &edges : {x->children, x->neighbors})
        if (!edges.empty()) {
          vector<Json> nodes;
          for (auto n : edges)
            nodes.emplace_back(pointerName(n));
          links.emplace_back(move(nodes));
        }
      return Json(move(links));
    } else
      return Json(string("pointer#") +
                  to_string(reinterpret_cast<uintptr_t>(x)));
  } else if constexpr (Bitset<V>::value)
    return Json(string("set bits: ") + to_string(x.count()));
  else if constexpr (Pair<V>::value) {
    if (depth > 3)
      return Json("â€¦");
    ++depth;
    Json j(vector<Json>{value(x.first), value(x.second)});
    --depth;
    return j;
  } else if constexpr (Iterable<T>::value) {
    if (depth > 3)
      return Json("â€¦");
    ++depth;
    vector<Json> a;
    int n = 0;
    for (const auto &item : x) {
      if (n++ >= limit) {
        a.emplace_back("â€¦");
        break;
      }
      a.push_back(value(item));
    }
    --depth;
    return Json(move(a));
  } else if constexpr (Adapter<V>::value) {
    if (depth > 3)
      return Json("â€¦");
    ++depth;
    auto copy = x;
    vector<Json> a;
    while (!copy.empty() && int(a.size()) < limit) {
      if constexpr (Front<V>::value)
        a.push_back(value(copy.front()));
      else
        a.push_back(value(copy.top()));
      copy.pop();
    }
    if (!copy.empty())
      a.emplace_back("â€¦");
    --depth;
    return Json(move(a));
  } else
    return Json("<internal>");
}
inline Json listOutput(ListNode *p) {
  vector<Json> a;
  unordered_set<ListNode *> seen;
  while (p && a.size() < 512) {
    if (!seen.insert(p).second) {
      a.emplace_back("cycle");
      break;
    }
    a.push_back(value(p->val));
    p = p->next;
  }
  return Json(move(a));
}
template <class T> Json treeOutput(T *p) {
  vector<Json> a;
  if (p) {
    queue<T *> q;
    q.push(p);
    while (!q.empty() && a.size() < 512) {
      auto r = q.front();
      q.pop();
      if (!r) {
        a.emplace_back();
        continue;
      }
      a.push_back(value(r->val));
      q.push(r->left);
      q.push(r->right);
    }
  }
  while (!a.empty() && a.back().kind == Json::Null)
    a.pop_back();
  return Json(move(a));
}
inline Json graphOutput(Node *p) {
  vector<Json> a;
  if (!p)
    return Json(a);
  map<int, Node *> m;
  queue<Node *> q;
  q.push(p);
  m[p->val] = p;
  while (!q.empty()) {
    auto r = q.front();
    q.pop();
    for (auto n : r->neighbors)
      if (!m.count(n->val)) {
        m[n->val] = n;
        q.push(n);
      }
  }
  for (auto [k, r] : m) {
    vector<Json> row;
    for (auto n : r->neighbors)
      row.push_back(value(n->val));
    a.emplace_back(move(row));
  }
  return Json(move(a));
}
inline Json randomOutput(Node *p) {
  vector<Json> a;
  unordered_map<Node *, int> m;
  int i = 0;
  for (auto r = p; r && i < 512; r = r->next)
    m[r] = i++;
  for (auto r = p; r && a.size() < 512; r = r->next)
    a.emplace_back(vector<Json>{value(r->val),
                                r->random ? value(m.at(r->random)) : Json()});
  return Json(move(a));
}
inline Json nextOutput(Node *p) {
  vector<Json> a;
  while (p) {
    auto first = p;
    for (auto r = p; r; r = r->next)
      a.push_back(value(r->val));
    a.emplace_back("#");
    p = first->left ? first->left : first->right;
  }
  return Json(move(a));
}
inline Json result(ListNode *p) { return listOutput(p); }
inline Json result(TreeNode *p) { return treeOutput(p); }
template <class T> Json result(const T &x) {
  bool old = tracing;
  tracing = false;
  int oldLimit = limit;
  limit = 512;
  auto j = value(x);
  limit = oldLimit;
  tracing = old;
  return j;
}
inline vector<Json> frames;
inline size_t stepCount = 0;
inline bool canRecord() {
  ++stepCount;
  return frames.size() < 240;
}
inline void record(int line, initializer_list<pair<const char *, Json>> vars,
                   const char *phase = "before") {
  vector<Json> v;
  for (auto &[key, x] : vars) {
    if (x.kind == Json::String && x.str == "<internal>")
      continue;
    v.emplace_back(vector<Json>{Json(key), x});
  }
  frames.emplace_back(vector<Json>{Json(double(line)), Json(move(v)),
                                   structureSnapshot(), Json(phase),
                                   callSnapshot()});
}
inline void operation(const string &name, const Json &args,
                      const Json &output) {
  ++stepCount;
  if (frames.size() < 240)
    frames.emplace_back(vector<Json>{
        Json(0.0),
        Json(vector<Json>{Json(vector<Json>{Json("operation"), Json(name)}),
                          Json(vector<Json>{Json("arguments"), args}),
                          Json(vector<Json>{Json("returned"), output})}),
        structureSnapshot(), Json("operation"), callSnapshot()});
}
} // namespace engine
inline int guess(int m) {
  return m == engine::secret ? 0 : m > engine::secret ? -1 : 1;
}
