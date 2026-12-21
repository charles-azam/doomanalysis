"""Common population observations and source-specific fields in the regional age atlas."""

from dataclasses import dataclass, field
from typing import Literal, TypedDict

from shapely import Geometry

from regional_maps import outlines

type N = int | float
type Kind = Literal["count", "sample", "survey"]
type Series = dict[int, list[N]]


@dataclass(kw_only=True)
class Area:
    key: str
    name: str
    shape: Geometry | None = None
    observations: Series = field(default_factory=dict)
    balance: Series = field(default_factory=dict)


class Observation(TypedDict, total=False):
    id: str
    name: str
    d: str
    point: tuple[int, int]
    tiny: bool
    values: list[list[N] | None]
    balance: Series


class Sheet(TypedDict):
    kind: Kind
    sources: list[str]
    years: list[int]
    bands: list[int]
    areas: list[Observation]
    labels: list[tuple[int, int, str]]


@dataclass(kw_only=True)
class Profile:
    code: str
    kind: Kind = "count"
    bands: list[int] = field(default_factory=lambda: list(range(0, 81, 5)))
    sources: dict[int, str] = field(default_factory=dict)
    areas: dict[str, Area] = field(default_factory=dict)

    def finish(self) -> Sheet:
        years = sorted(self.sources)
        areas: list[Observation] = []
        shapes = {key: a.shape for key, a in self.areas.items() if a.shape is not None}
        paths, labels = outlines(country=self.code, shapes=shapes)
        for key, area in sorted(self.areas.items()):
            entry = Observation(
                id=key, name=area.name, values=[area.observations.get(yr) for yr in years],
            )
            if key in paths:
                outline = paths[key]
                entry.update(d=outline["d"], point=outline["point"])
                if outline["tiny"]:
                    entry["tiny"] = True
            if area.balance:
                entry["balance"] = area.balance
            areas.append(entry)
        assert years and paths and len(areas) >= 2, self.code
        return Sheet(
            kind=self.kind, sources=[self.sources[year] for year in years], years=years,
            bands=self.bands, areas=areas, labels=labels,
        )
