"""The made-up sample data loads and covers each way to start a Run."""

from api.sample_data import load_sample_briefs


def test_the_sample_briefs_cover_each_way_to_start() -> None:
    samples = load_sample_briefs()
    assert len({sample.id for sample in samples}) == len(samples)
    kinds = {(s.brief_kind, s.technology, s.staffing_path) for s in samples}
    assert kinds == {
        ("product", "open", "hiring"),
        ("product", "chosen", "bench"),
        ("technical", "chosen", "hiring"),
    }
