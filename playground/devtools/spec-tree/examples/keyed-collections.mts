import type { ExampleChapter } from "./types.mts";

/**
 * Keyed collections (sec-keyed-collections and children): the count a typed
 * collection reports, the members that walk it, the type it reports as its own,
 * which values are of it, how it acquires its type, and the collection that has
 * none of it. All outputs verified by scripts/validate-examples.mts against the
 * built engine.
 */
export const keyedCollections: ExampleChapter = [
  {
    section: "sec-keyed-collections",
    title: "Every position follows from the type arguments",
    summary:
      "A Map.<K, V> takes its key and value at the declared types, answers V | undefined from a lookup, and reports a count of its own.",
    code:
      'const m = new Map.<string, uint8>();\nm.set("a", 1);\nconsole.log(m.get("a"), m.get("missing"), m.size);',
    expected: "1 (typed) undefined 1 (typed)",
  },
  {
    section: "sec-collection-size",
    title: "Count elements with one index type",
    summary: "Typed collections and typed arrays report sizes in the same index type. Ordinary collections retain Number sizes.",
    code: 'const m = new Map.<string, uint8>();\nm.set("a", 1);\nconst a: [].<uint8> = [1, 2, 3];\nconsole.log(m.size < a.length, Reflect.typeOf(m.size) === Reflect.typeOf(a.length));\nconsole.log(Reflect.typeOf(m.size) === uint64, Reflect.typeOf(new Map().size) === number);',
    expected: "true true\ntrue true",
  },
  {
    section: "sec-collection-size",
    title: "A weak collection reports no count",
    summary: "WeakMap and WeakSet have no size: what they hold may be reclaimed between one step of a walk and the next, so there is no count to report.",
    code: "const w: WeakMap.<object, uint8> = new WeakMap();\nconst n = w.size;",
    throws: "rt-undeclared-member",
    expected: "",
  },
  {
    section: "sec-collection-iteration",
    title: "A Map iterates as pairs, a Set as its elements",
    summary:
      "keys, values and entries carry the element types, and a chain of iterator helpers keeps them.",
    code:
      'const m = new Map.<string, uint8>();\nm.set("a", 1);\nm.set("b", 2);\nconsole.log(m.keys().toArray().join(","), m.values().toArray().join(","));\nconsole.log(m.entries().toArray().length, [...m][0][0]);',
    expected: "'a,b' '1,2'\n2 'a'",
  },
  {
    section: "sec-collection-iteration",
    title: "Receive value, key and collection in order",
    summary: "The callback receives the admitted byte first, its string key second and the original map third.",
    code: 'const m = new Map.<string, uint8>();\nm.set("a", 1);\nm.forEach((value, key, owner) => {\n  console.log(value is uint8, key is string, key, owner === m);\n});',
    expected: "true true 'a' true",
  },
  {
    section: "sec-collection-runtimetypeof",
    title: "A collection reports the type it was built at",
    summary:
      "Carried rather than inferred: a Map.<string, uint8> and a Map.<string, string> have the same shape and the same prototype, so only the carried arguments tell them apart.",
    code:
      "const typed = new Map.<string, uint8>();\nconst plain = new Map();\nconsole.log(Reflect.typeOf(typed) === (type Map.<string, uint8>));\nconsole.log(Reflect.typeOf(typed) === (type Map.<string, string>), Reflect.typeOf(plain) === (type Map));",
    expected: "true\nfalse true",
  },
  {
    section: "sec-collection-membership",
    title: "Membership discriminates on the type arguments",
    summary:
      "An instantiation is a claim about what a collection will accept next, not about what it currently holds - so an untyped Map is of no instantiation however its entries look.",
    code:
      'const typed = new Map.<string, uint8>();\nconst plain = new Map();\nplain.set("a", 1);\nconsole.log(typed is Map.<string, uint8>, typed is Map.<string, string>);\nconsole.log(plain is Map.<string, uint8>, plain is Map);',
    expected: "true false\nfalse true",
  },
  {
    section: "sec-collection-construction",
    title: "A seed is checked on the way in",
    summary: "Acquiring the type is the same operation as checking that the value was already of it, so a constructor's seed cannot smuggle an entry past the element type.",
    code: 'const s = new Set.<uint8>(["a"]);',
    throws: "rt-collection-seed",
    expected: "",
  },
  {
    section: "sec-collection-construction",
    title: "A seeded entry is converted, not merely checked",
    summary:
      "A boundary converts, so an element that entered through the constructor and one that entered through add are of one type afterwards.",
    code:
      "const s = new Set.<uint8>([1]);\ns.add(2);\nconsole.log([...s].map((v) => Reflect.typeOf(v) === (type uint8)).join(\",\"));",
    expected: "'true,true'",
  },
  {
    section: "sec-collection-construction",
    title: "A subclass of an instantiation carries it",
    summary:
      "The heritage's type arguments reach the instance, and a subclass of that subclass inherits them.",
    code:
      "class M extends Map.<string, uint8> { }\nclass N extends M { }\nconsole.log(new M() is Map.<string, uint8>, new N() is Map.<string, uint8>);",
    expected: "true true",
  },
  {
    section: "sec-collection-key-positions",
    title: "A key is checked, not converted",
    summary: "A boundary converts, and a key is a store whose value is also an identity - so the string conversion does not reach it. Without this, a number key and the string of it were one entry where an untyped Map holds two.",
    code: "const m = new Map.<string, uint8>();\nconst n = (1 := any);\nm.set(n, 1);",
    throws: "TypeError",
    expected: "",
  },
  {
    section: "sec-collection-key-positions",
    title: "A value position still converts",
    summary:
      "The rule reaches identity-bearing positions only. A Map's value is an ordinary store and keeps the whole conversion rule, and an array's element is not identity-bearing either.",
    code:
      'const m = new Map.<uint8, string>();\nconst n = (1 := any);\nm.set(1, n);\nconst a: [].<string> = [];\na.push(n);\nconsole.log(m.get(1), a[0]);',
    expected: "'1' '1'",
  },
  {
    section: "sec-set-operation-probes",
    title: "Unrelated element types intersect to nothing",
    summary:
      "A probe an operation performs is a question with a known answer, not a test a user wrote - so it reads as false, and the fold holds whichever operand is walked.",
    code:
      'const a = new Set.<uint8>([1]);\nconst b = new Set.<string>(["x"]);\nconsole.log(a.intersection(b).size, b.intersection(a).size);\nconsole.log(a.isDisjointFrom(b), b.isDisjointFrom(a));',
    expected: "0 (typed) 0 (typed)\ntrue true",
  },
  {
    section: "sec-untyped-collections",
    title: "A collection with no type arguments is untouched",
    summary:
      "size is a Number, keys and values are unconstrained, and no program that does not use these types can observe any of the typed surface.",
    code:
      'const m = new Map();\nm.set(1, "a");\nm.set("b", {});\nconsole.log(typeof m.size, m.size + 1, m.size < [1, 2].length);',
    expected: "'number' 3 false",
  },
  {
    section: "sec-untyped-collections",
    title: "The two forms coexist without interacting",
    summary:
      "An instantiation adds nothing to the shared prototype and changes nothing about the constructor.",
    code:
      'const typed = new Set.<uint8>();\nconst plain = new Set();\nplain.add("anything");\nconsole.log(plain.size, Object.getPrototypeOf(typed) === Set.prototype);',
    expected: "1 true",
  },
  {
    section: "sec-typed-standard-library-statics",
    title: "Follow element types through Map.groupBy",
    summary: "A typed input supplies the callback’s element type. Its string result selects the key type, and each group contains the original bytes.",
    code: 'const scores: [].<uint8> = [1, 2, 1];\nconst grouped = Map.groupBy(scores, (n: uint8): string => n > 1 ? "high" : "low");\nconsole.log(grouped.get("low")?.join(","), grouped.get("high")?.join(","));\nconsole.log(grouped.get("low")?.[0] is uint8, grouped is Map.<string, [].<uint8>>);',
    expected: "'1,1' '2'\ntrue true",
  },
  {
    section: "sec-getsetrecord-revised",
    title: "Read an index size or convert a set-like size",
    summary: "A typed set supplies a uint64 count directly. The ordinary set-like object converts its size once before the union reads its keys.",
    code: 'const base = new Set.<uint8>([1]);\nconst typed = new Set.<uint8>([2]);\nlet conversions = 0;\nconst like = {\n  size: { valueOf() { conversions++; return 1; } },\n  has: v => v === 3,\n  keys: () => [3][Symbol.iterator]()\n};\nconsole.log(typed.size is uint64, [...base.union(typed)].join(","));\nconsole.log([...base.union(like)].join(","), conversions);',
    expected: "true '1,2'\n'1,3' 1",
  },
];
