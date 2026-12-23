from math import radians, sin, cos, asin, sqrt
from collections import Counter

def distance_km(a, b):
    lat1, lat2 = radians(a.latitude), radians(b.latitude)
    dlat = lat2 - lat1
    dlon = radians(b.longitude - a.longitude)
    h = sin(dlat / 2) ** 2 + cos(lat1) * cos(lat2) * sin(dlon / 2) ** 2
    return 6371 * 2 * asin(min(1, sqrt(h)))

def recurring_clusters(items, radius_km=1):
    groups = []
    remaining = set(range(len(items)))
    while remaining:
        first = remaining.pop()
        group, queue = [first], [first]
        while queue:
            index = queue.pop()
            a = items[index]
            nearby = [j for j in remaining if items[j].city == a.city and
                items[j].category == a.category and distance_km(a, items[j]) <= radius_km]
            for j in nearby:
                remaining.remove(j)
                group.append(j)
                queue.append(j)
        if len(group) >= 2:
            members = [items[j] for j in group]
            locality = Counter(i.locality for i in members).most_common(1)[0][0]
            groups.append({"city":members[0].city, "locality":locality,
                "category":members[0].category, "count":len(members)})
    return sorted(groups, key=lambda g: (-g["count"],g["city"],g["locality"]))
