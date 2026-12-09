.PHONY: check test build serve clean

check:
	for f in assets/*.js; do node --check "$$f"; done
	python3 tools/build_search_index.py
	python3 tools/check.py

test:
	node --test tools/course.test.js

build: check

serve:
	python3 -m http.server 8765

clean:
	rm -f index.json.tmp
