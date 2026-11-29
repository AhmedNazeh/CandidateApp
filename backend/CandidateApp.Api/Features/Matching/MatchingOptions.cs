namespace CandidateApp.Api.Features.Matching;

internal sealed class MatchingOptions
{
    public const string SectionName = "Matching";

    public int LocationPoints { get; set; }
    public int MajorPoints { get; set; }
    public int EducationPoints { get; set; }
    public int SkillPoints { get; set; }
    public int KeywordPoints { get; set; }
}
