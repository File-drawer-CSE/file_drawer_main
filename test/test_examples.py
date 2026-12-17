"""Check that the example in examples/ runs start to finish."""

import runpy
from pathlib import Path

WALKTHROUGH = Path(__file__).parents[1] / "examples" / "walkthrough.py"


def test_walkthrough_runs_and_finds_the_null_result(capsys):
    main = runpy.run_path(str(WALKTHROUGH))["main"]
    titles = main()
    assert titles == ["Recalling past charitable acts does not reduce subsequent donations"]
    assert "Searchable now: 0 studies" in capsys.readouterr().out  # hidden until approved
