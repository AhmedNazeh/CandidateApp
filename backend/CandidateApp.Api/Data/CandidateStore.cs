using CandidateApp.Api.Domain;

namespace CandidateApp.Api.Data;

// Read-only, in-memory sample data. Registered as a singleton in Program.cs.
public sealed class CandidateStore
{
    public IReadOnlyList<Candidate> Candidates { get; } =
    [
        new(1, "Sara Alqahtani", Major.Marketing, City.Riyadh, "Bachelor's", 4,
            "Marketing graduate with hands-on social media campaigns and brand communication.",
            ["Social Media", "Communication", "Content Writing"]),

        new(2, "Omar Al-Harbi", Major.Marketing, City.Jeddah, "Bachelor's", 2,
            "Marketing graduate focused on social media growth and customer engagement.",
            ["Social Media", "Communication"]),

        new(3, "Lina Al-Otaibi", Major.Marketing, City.Riyadh, "Bachelor's", 1,
            "Marketing graduate with SEO and blog content experience.",
            ["SEO", "Content Writing"]),

        new(4, "Faisal Al-Dossari", Major.BusinessAdministration, City.Riyadh, "Bachelor's", 3,
            "Business administration graduate with strong client communication and social channel management.",
            ["Communication", "Social Media"]),

        new(5, "Noura Al-Shehri", Major.Marketing, City.Dammam, "Master's", 5,
            "Marketing manager with brand strategy and public relations experience.",
            ["Brand Strategy", "Public Relations", "Communication"]),

        new(6, "Yousef Al-Qahtani", Major.ComputerScience, City.Riyadh, "Bachelor's", 3,
            "Software developer with data analysis and backend experience.",
            ["Python", "SQL", "Data Analysis"]),

        new(7, "Reem Al-Ghamdi", Major.Finance, City.Khobar, "Bachelor's", 4,
            "Financial analyst with forecasting and reporting experience.",
            ["Financial Modeling", "Excel", "Communication"]),

        new(8, "Khalid Al-Mutairi", Major.GraphicDesign, City.Jeddah, "Diploma", 2,
            "Graphic designer for digital ads and social media visuals.",
            ["Adobe Photoshop", "Illustrator", "Social Media"]),

        new(9, "Hessa Al-Zahrani", Major.BusinessAdministration, City.Dammam, "Bachelor's", 6,
            "Project coordinator with leadership and stakeholder communication skills.",
            ["Project Management", "Communication", "Leadership"]),

        new(10, "Abdullah Al-Subaie", Major.ComputerScience, City.Jeddah, "Master's", 7,
            "Senior engineer working on cloud platforms and team leadership.",
            ["Python", "Cloud Computing", "Leadership"]),
    ];
}
