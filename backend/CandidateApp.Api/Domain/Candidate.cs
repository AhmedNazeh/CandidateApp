namespace CandidateApp.Api.Domain;

public enum City { Riyadh, Jeddah, Dammam, Khobar }

public enum Major { Marketing, ComputerScience, Finance, BusinessAdministration, GraphicDesign }

public sealed record Candidate(
    int Id,
    string Name,
    Major Major,
    City City,
    string EducationLevel,
    int YearsOfExperience,
    string Summary,
    IReadOnlyList<string> Skills);
