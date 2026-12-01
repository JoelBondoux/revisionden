### Fixed

- S4 (Codex on #452): a number answer whose question names a lone or subscripted letter ("predict y") must set `answer.subject` or give `answer.no_subject`, a reason (new schema field). The S4 guard now finds the letters by the shape of the text instead of a list of verbs. r6-0106 and r15-0101, -0102 and -0106 give their reasons; Statistics s6-0105 and s6-0106 set subject y, and s3-0101, s3-0102, s4-0106 and s4-0118 give reasons (ported from #430, whose older head landed in train #452); the changed items passed the quote check, blind answer and review again.
